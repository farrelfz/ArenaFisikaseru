// ==========================================================================
// AAS FISIKA XII SMAN 78 - MODUL INTEGRASI SPREADSHEET & SINKRONISASI HASIL
// ==========================================================================

const SpreadsheetService = {
    async sync(showNotification = false) {
        let fetchedRows = [];
        let isConnected = false;
        let data = null; // WAJIB deklarasi di scope luar — dipakai oleh auto-sync reconciliation di bawah

        const webhookUrl = localStorage.getItem(CONFIG.STORAGE_KEYS.WEBHOOK) || CONFIG.DEFAULT_WEBHOOK_URL;

        // 1. Prioritas Utama: Ambil langsung dari Google Apps Script Web App (pasti hanya murid, skip bank soal)
        if (webhookUrl && webhookUrl.startsWith("http")) {
            try {
                const res = await fetch(webhookUrl, { cache: 'no-store' });
                if (res.ok) {
                    data = await res.json();

                    // Status ujian dari server disimpan TERPISAH (State.serverStatus, TTL 10 menit).
                    // Tidak menyentuh override manual lokal guru, sehingga mode 'auto' tetap jadwal.
                    if (data && typeof data.examIsOpen === 'boolean') {
                        const previousStatus = State.examConfig.isOpen;
                        State.setServerStatus(data);
                        App.applyExamConfigUI();

                        // Beri notifikasi langsung jika ujian baru saja dibuka oleh Guru
                        if (!previousStatus && State.examConfig.isOpen) {
                            Utils.showToast("🟢 Pendaftaran Ujian telah RESMI DIBUKA oleh Guru! Silakan lengkapi identitas untuk memulai.", true);
                        }
                    }

                    if (data && Array.isArray(data.rows) && data.rows.length > 0) {
                        fetchedRows = data.rows.map((rowCells, idx) => {
                            return this._parseGvizRow(rowCells, idx);
                        }).filter(Boolean);
                        isConnected = true;
                    } else if (data && data.status === 'active') {
                        // Terhubung dengan sukses ke Apps Script tapi data murid di spreadsheet masih kosong
                        isConnected = true;
                    }
                }
            } catch (err) {
                console.warn("Apps Script Web App GET tidak merespons, mencoba GVIZ:", err);
            }
        }

        // 2. Fallback: Ambil data via Google Visualization API (JSONP format)
        if (!isConnected && CONFIG.SPREADSHEET_ID) {
            try {
                const res = await fetch(CONFIG.SPREADSHEET_GVIZ_URL, { cache: 'no-store' });
                if (res.ok) {
                    const text = await res.text();
                    const jsonStart = text.indexOf('{');
                    const jsonEnd = text.lastIndexOf('}') + 1;
                    if (jsonStart >= 0 && jsonEnd > jsonStart) {
                        const parsed = JSON.parse(text.substring(jsonStart, jsonEnd));
                        if (parsed.table && parsed.table.rows) {
                            fetchedRows = parsed.table.rows.map((r, idx) => {
                                const cells = r.c.map(cell => (cell ? cell.v : ''));
                                return this._parseGvizRow(cells, idx);
                            }).filter(Boolean);
                            isConnected = true;
                        }
                    }
                }
            } catch (e) {
                console.warn("GVIZ API tidak merespons, mencoba fallback CSV:", e);
            }
        }

        // 3. Fallback baca via CSV jika GVIZ gagal
        if (!isConnected && CONFIG.SPREADSHEET_ID) {
            try {
                const res = await fetch(CONFIG.SPREADSHEET_CSV_URL, { cache: 'no-store' });
                if (res.ok) {
                    const csvText = await res.text();
                    const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
                    if (lines.length > 1) {
                        fetchedRows = lines.slice(1).map((line, idx) => {
                            const cells = this._parseCsvLine(line);
                            return this._parseCsvRow(cells, idx);
                        }).filter(Boolean);
                        isConnected = true;
                    }
                }
            } catch (e) {
                console.warn("Fallback CSV juga tidak merespons:", e);
            }
        }

        this._updateConnectionIndicator(isConnected);

        // 3. Gabungkan data spreadsheet ke State dengan sanitasi ketat (mencegah format usang 35 soal)
        // AUTO-SYNC RECONCILIATION: hapus data lokal yang identitasnya (nama+kelas+absen) TIDAK ADA di spreadsheet
        //   (mencegah siswa terkunci selamanya setelah guru menghapus datanya). IP tidak dipakai sebagai kunci.
        if (isConnected && data && data.status === 'active') {
            const validKeys = new Set(
                fetchedRows.map(r => State.sanitizeRecord(r)).filter(Boolean)
                    .map(r => State.identityKeyFor(r.name, r.className, r.absen))
            );

            // Kumpulan record yang MASIH menunggu dikirim ke spreadsheet — JANGAN dihapus.
            const pendingKeys = new Set(
                this._getPendingQueue().map(r => State.identityKeyFor(r.name, r.className, r.absen))
            );

            const beforeCount = State.leaderboardRecords.length;
            State.leaderboardRecords = State.leaderboardRecords.filter(rec => {
                const ip = String(rec.ip || '').trim();
                const key = State.identityKeyFor(rec.name, rec.className, rec.absen);
                // Pertahankan record yang belum punya IP final (masih dalam proses sync)
                if (ip === '0.0.0.0' || ip === '' || ip === 'Mendeteksi...') return true;
                if (pendingKeys.has(key)) return true;
                return validKeys.has(key);
            });

            // Bersihkan ipLockRegistry (legacy, tanpa efek kunci): entri yang identitasnya sudah tidak ada
            Object.keys(State.ipLockRegistry).forEach(ip => {
                const cleanIp = String(ip).trim();
                if (cleanIp === '0.0.0.0' || cleanIp === '' || cleanIp === 'Mendeteksi...') return;
                const rec = State.ipLockRegistry[ip];
                const recKey = rec ? State.identityKeyFor(rec.name, rec.className, rec.absen) : null;
                if (recKey && (pendingKeys.has(recKey) || validKeys.has(recKey))) return;
                delete State.ipLockRegistry[ip];
            });

            if (beforeCount !== State.leaderboardRecords.length) {
                console.log(`[Auto-Sync] ${beforeCount - State.leaderboardRecords.length} record lokal dihapus (tidak ada di spreadsheet).`);
            }
        }

        if (fetchedRows.length > 0) {
            fetchedRows.forEach(remoteRec => {
                const sanitized = State.sanitizeRecord(remoteRec);
                if (!sanitized) return;
                const sanitizedKey = State.identityKeyFor(sanitized.name, sanitized.className, sanitized.absen);
                const existingIdx = State.leaderboardRecords.findIndex(
                    l => State.identityKeyFor(l.name, l.className, l.absen) === sanitizedKey
                );
                if (existingIdx >= 0) {
                    State.leaderboardRecords[existingIdx] = this._mergeRemoteRecord(State.leaderboardRecords[existingIdx], sanitized);
                } else {
                    State.leaderboardRecords.push(sanitized);
                }
                State.ipLockRegistry[sanitized.ip] = sanitized;
            });
        }
        State.save();

        if (showNotification) {
            if (isConnected) {
                Utils.showToast(`Berhasil sinkronisasi dengan Google Spreadsheet (${fetchedRows.length} data diterima).`);
            } else {
                Utils.showToast("Menggunakan data cache lokal (koneksi Spreadsheet offline).", false);
            }
        }

        return isConnected;
    },

    // Gabungkan record server ke record lokal. Field yang hanya ada di perangkat
    // (answersJson, lockdown, autoSubmitReason) dipertahankan bila server tidak memilikinya.
    _mergeRemoteRecord(local, remote) {
        const remoteAnswers = remote.answersJson && remote.answersJson !== "{}" ? remote.answersJson : null;
        // GET publik tidak membawa IP (kolom 13 kosong -> placeholder 'remote_N'): pertahankan IP lokal bila ada
        const remoteIpIsPlaceholder = !remote.ip || /^remote_\d+$/.test(remote.ip);
        return State.sanitizeRecord({
            ...local,
            ...remote,
            ip: remoteIpIsPlaceholder && local && local.ip ? local.ip : remote.ip,
            answersJson: remoteAnswers || (local && local.answersJson) || remote.answersJson || "{}",
            lockdown: remote.lockdown != null ? remote.lockdown : (local ? local.lockdown : undefined),
            autoSubmitReason: remote.autoSubmitReason != null ? remote.autoSubmitReason : (local ? local.autoSubmitReason : undefined)
        });
    },

    async pushRecord(record) {
        // Simpan langsung ke lokal agar data TIDAK PERNAH hilang meski jaringan gagal
        // Kunci identitas (nama+kelas+absen), bukan IP: dua siswa di IP NAT yang sama tidak saling menimpa
        const recordKey = State.identityKeyFor(record.name, record.className, record.absen);
        const existingIdx = State.leaderboardRecords.findIndex(
            r => State.identityKeyFor(r.name, r.className, r.absen) === recordKey
        );
        if (existingIdx >= 0) State.leaderboardRecords[existingIdx] = record;
        else State.leaderboardRecords.push(record);

        State.ipLockRegistry[record.ip] = record;
        State.save();

        // Kirim ke Google Apps Script Webhook dengan verifikasi respons + antrean retry.
        // Jika gagal, record disimpan di antrean pending dan otomatis dikirim ulang
        // saat aplikasi dibuka kembali / polling berkala berikutnya.
        const webhookUrl = localStorage.getItem(CONFIG.STORAGE_KEYS.WEBHOOK) || CONFIG.DEFAULT_WEBHOOK_URL;
        if (!webhookUrl || !webhookUrl.startsWith("http")) {
            this.enqueuePending(record);
            Utils.showToast("Hasil ujian disimpan di penyimpanan lokal perangkat.", false);
            return { sent: false, reason: "no_webhook" };
        }

        const outcome = await this._sendRecordWithRetry(record, webhookUrl);
        if (outcome.sent) {
            Utils.showToast("Hasil ujian berhasil dikirim dan tersimpan di Google Spreadsheet!");
        } else {
            this.enqueuePending(record);
            Utils.showToast("Tersimpan di perangkat. Pengiriman ke Spreadsheet akan dicoba ulang otomatis.", false);
        }
        return outcome;
    },

    // =========================================================================
    // PENGIRIMAN TERVERIFIKASI (ANTI DATA-HILANG)
    // =========================================================================
    // Apps Script mengembalikan HTTP 302 yang di-redirect, dan re-POST ke endpoint
    // echo menghasilkan 405 sehingga respons POST TIDAK dapat diandalkan untuk dibaca
    // dari browser. Karena itu strategi yang benar adalah:
    //   1. POST record (fire, tanpa perlu membaca bodynya)
    //   2. READ-BACK: GET kembali seluruh data kelas & pastikan baris siswa benar-benar ada
    //      -> Inilah bukti nyata data tersimpan (bukan sekadar asumsi seperti mode no-cors lama).
    async _sendRecordWithRetry(record, webhookUrl) {
        // Tanpa URL webhook yang valid: jangan fetch sama sekali
        if (typeof webhookUrl !== "string" || !webhookUrl.trim().startsWith("http")) {
            return { sent: false, reason: "no_webhook" };
        }
        const attempts = (CONFIG.SYNC_RETRY && CONFIG.SYNC_RETRY.MAX_ATTEMPTS) || 5;
        const baseDelay = (CONFIG.SYNC_RETRY && CONFIG.SYNC_RETRY.BASE_DELAY_MS) || 1200;
        const timeoutMs = (CONFIG.SYNC_RETRY && CONFIG.SYNC_RETRY.REQUEST_TIMEOUT_MS) || 20000;

        let lastError = "";
        for (let attempt = 1; attempt <= attempts; attempt++) {
            const controller = (typeof AbortController !== "undefined") ? new AbortController() : null;
            const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
            try {
                // 1. Kirim payload (POST). Method tetap 'text/plain' agar bebas preflight CORS.
                await fetch(webhookUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify(record),
                    redirect: 'follow',
                    signal: controller ? controller.signal : undefined
                });
                if (timer) clearTimeout(timer);

                // 2. READ-BACK: verifikasi bahwa baris siswa memang tersimpan di shell
                //    (beri jeda singkat agar penulisan Apps Script selesai).
                await new Promise(r => setTimeout(r, 900));
                const verified = await this._verifyRecordPersisted(record);
                if (verified) {
                    return { sent: true, status: "verified" };
                }
                lastError = "record belum terlihat di spreadsheet (read-back)";
            } catch (err) {
                if (timer) clearTimeout(timer);
                lastError = (err && err.name === "AbortError") ? "timeout" : String(err && err.message ? err.message : err);
            }
            // Backoff eksponensial sebelum percobaan berikutnya
            if (attempt < attempts) {
                await new Promise(r => setTimeout(r, baseDelay * Math.pow(2, attempt - 1)));
            }
        }
        console.warn("Gagal memverifikasi penyimpanan record ke Spreadsheet setelah " + attempts + " percobaan:", lastError);
        return { sent: false, reason: lastError };
    },

    // Membaca ulang data spreadsheet dan memastikan baris (nama + kelas + absen) ada.
    // Mengembalikan true jika record terkonfirmasi tersimpan.
    async _verifyRecordPersisted(record) {
        const targetName = String(record.name || "").trim().toLowerCase();
        const targetClass = String(record.className || "").trim().toLowerCase();
        const targetAbsen = parseInt(record.absen, 10);

        // Coba lewat Apps Script GET terlebih dahulu (paling akurat & cepat)
        const webhookUrl = localStorage.getItem(CONFIG.STORAGE_KEYS.WEBHOOK) || CONFIG.DEFAULT_WEBHOOK_URL;
        if (webhookUrl && webhookUrl.startsWith("http")) {
            try {
                const res = await fetch(webhookUrl, { cache: 'no-store' });
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.rows)) {
                        const found = data.rows.some(row => {
                            const parsed = this._parseGvizRow(row, 0);
                            if (!parsed) return false;
                            return String(parsed.name).trim().toLowerCase() === targetName &&
                                   String(parsed.className).trim().toLowerCase() === targetClass &&
                                   parseInt(parsed.absen, 10) === targetAbsen;
                        });
                        if (found) return true;
                    }
                }
            } catch (e) { /* lanjut ke fallback GVIZ */ }
        }

        // Fallback: GVIZ publik (dilewati bila SPREADSHEET_ID kosong)
        if (!CONFIG.SPREADSHEET_ID) return false;
        try {
            const res2 = await fetch(CONFIG.SPREADSHEET_GVIZ_URL, { cache: 'no-store' });
            if (res2.ok) {
                const text = await res2.text();
                const jsonStart = text.indexOf('{');
                const jsonEnd = text.lastIndexOf('}') + 1;
                if (jsonStart >= 0 && jsonEnd > jsonStart) {
                    const parsed = JSON.parse(text.substring(jsonStart, jsonEnd));
                    if (parsed.table && parsed.table.rows) {
                        return parsed.table.rows.some(r => {
                            const cells = r.c.map(cell => (cell ? cell.v : ''));
                            const rec = this._parseGvizRow(cells, 0);
                            if (!rec) return false;
                            return String(rec.name).trim().toLowerCase() === targetName &&
                                   String(rec.className).trim().toLowerCase() === targetClass &&
                                   parseInt(rec.absen, 10) === targetAbsen;
                        });
                    }
                }
            }
        } catch (e) { /* verifikasi gagal -> anggap belum tersimpan */ }

        return false;
    },

    // =========================================================================
    // ANTREAN PENDING (PERSISTEN DI LOCALSTORAGE)
    // =========================================================================
    _getPendingQueue() {
        try {
            const raw = localStorage.getItem(CONFIG.STORAGE_KEYS.PENDING_SYNC);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) { return []; }
    },

    _setPendingQueue(queue) {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEYS.PENDING_SYNC, JSON.stringify(queue));
        } catch (e) {}
    },

    enqueuePending(record) {
        const queue = this._getPendingQueue();
        const key = State.identityKeyFor(record.name, record.className, record.absen);
        const exists = queue.some(r => State.identityKeyFor(r.name, r.className, r.absen) === key || (r.id && r.id === record.id));
        if (!exists) {
            // queuedAt = waktu pengerjaan selesai; server menerima kiriman tertunda bila jatuh dalam jendela ujian
            queue.push({ ...record, queuedAt: record.queuedAt || record.timestamp || new Date().toISOString() });
            this._setPendingQueue(queue);
        }
    },

    // Mengirim ulang semua record yang masih tertahan di antrean pending.
    // Dipanggil saat boot aplikasi dan pada polling berkala.
    async flushPendingQueue(webhookUrl) {
        const queue = this._getPendingQueue();
        if (queue.length === 0) return { flushed: 0, remaining: 0 };

        const url = webhookUrl || localStorage.getItem(CONFIG.STORAGE_KEYS.WEBHOOK) || CONFIG.DEFAULT_WEBHOOK_URL;
        if (!url || !url.startsWith("http")) return { flushed: 0, remaining: queue.length };

        const stillPending = [];
        let flushed = 0;
        for (const rec of queue) {
            const outcome = await this._sendRecordWithRetry(rec, url);
            if (outcome.sent) flushed++;
            else stillPending.push(rec);
        }
        this._setPendingQueue(stillPending);
        if (flushed > 0) {
            console.log(`[Pending Sync] ${flushed} record tertahan berhasil dikirim ulang ke Spreadsheet.`);
        }
        return { flushed, remaining: stillPending.length };
    },

    getPendingCount() {
        return this._getPendingQueue().length;
    },

    _updateConnectionIndicator(isConnected) {
        const dot = document.getElementById('lobby-sheet-dot');
        const text = document.getElementById('lobby-sheet-status');
        if (dot && text) {
            if (isConnected) {
                dot.className = "w-2 h-2 rounded-full bg-emerald-500 animate-pulse";
                text.textContent = "Terhubung ke Google Spreadsheet";
                text.className = "text-emerald-700 font-medium";
            } else {
                dot.className = "w-2 h-2 rounded-full bg-slate-400";
                text.textContent = "Mode Mandiri (Database Lokal)";
                text.className = "text-slate-500 font-medium";
            }
        }
    },

    _parseGvizRow(cells, idx) {
        if (!cells || cells.length < 5) return null;

        // Deteksi format resmi tabel: Col 0 = No. Absen & Col 1 = Nama Siswa
        const col0Num = parseInt(cells[0], 10);
        const isNewFormat = !isNaN(col0Num) && col0Num >= 1 && col0Num <= 50 && typeof cells[1] === 'string' && isNaN(cells[1]);

        if (isNewFormat) {
            const absen = col0Num;
            const name = String(cells[1] || "Peserta").trim();
            const className = String(cells[2] || "XII A").trim();

            // Saring ketat: Baris WAJIB kelas resmi (XII A-XII C), BUKAN kode soal Q01-Q25, dan BUKAN tester
            if (!CONFIG.CLASSES.includes(className) || /^Q\d+$/i.test(name) || !name || name.length < 2 || name === "Peserta" || /tester|penguji/i.test(name)) {
                return null;
            }

            const grade = parseFloat(cells[3]) || 0;
            const totalScore = parseFloat(cells[5]) || 0;
            const correctCount = parseInt(cells[6], 10) || 0;
            const durStr = String(cells[9] || "0m 0s");
            let durationSec = 1800;
            const mMatch = durStr.match(/(\d+)m/);
            const sMatch = durStr.match(/(\d+)s/);
            if (mMatch) durationSec = parseInt(mMatch[1], 10) * 60 + (sMatch ? parseInt(sMatch[1], 10) : 0);
            const ip = String(cells[12] || `remote_${idx}`).trim();

            return {
                id: `gviz_res_${idx}_${Date.now()}`,
                timestamp: cells[11] || new Date().toISOString(),
                ip,
                name,
                className,
                absen,
                correctCount,
                academicGrade: grade,
                durationSec,
                totalScore,
                tabSwitches: (() => {
                    const raw = String(cells[10] || '');
                    const m = raw.match(/(\d+)x\s*Tab/i);
                    return m ? parseInt(m[1], 10) : (raw.includes('Tab') ? (parseInt(raw, 10) || 0) : 0);
                })(),
                answersJson: "{}"
            };
        }

        const legName = String(cells[2] || "").trim();
        const legClass = String(cells[3] || "").trim();
        if (!CONFIG.CLASSES.includes(legClass) || /^Q\d+$/i.test(legName) || !legName || legName.length < 2 || legName === "Peserta" || /tester|penguji/i.test(legName)) {
            return null;
        }

        return {
            id: `gviz_${idx}_${Date.now()}`,
            timestamp: cells[0] || new Date().toISOString(),
            ip: String(cells[1] || `remote_${idx}`).trim(),
            name: legName,
            className: legClass,
            absen: parseInt(cells[4], 10) || 1,
            correctCount: parseInt(cells[5], 10) || 0,
            academicGrade: parseFloat(cells[6]) || 0,
            durationSec: parseInt(cells[7], 10) || 0,
            baseScore: parseInt(cells[8], 10) || 0,
            speedBonus: parseInt(cells[9], 10) || 0,
            totalScore: parseFloat(cells[10]) || 0,
            tabSwitches: parseInt(cells[11], 10) || 0,
            answersJson: cells[12] ? String(cells[12]) : "{}"
        };
    },

    _parseCsvLine(line) {
        const result = [];
        let insideQuotes = false;
        let current = "";
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
                insideQuotes = !insideQuotes;
            } else if (char === ',' && !insideQuotes) {
                result.push(current.trim());
                current = "";
            } else {
                current += char;
            }
        }
        result.push(current.trim());
        return result.map(s => s.replace(/^"|"$/g, '').trim());
    },

    _parseCsvRow(cells, idx) {
        if (!cells || cells.length < 5) return null;
        const col0Num = parseInt(cells[0], 10);
        const isNewFormat = !isNaN(col0Num) && col0Num >= 1 && col0Num <= 50 && typeof cells[1] === 'string' && isNaN(cells[1]);

        if (isNewFormat) {
            const absen = col0Num;
            const name = String(cells[1] || "Peserta").trim();
            const className = String(cells[2] || "XII A").trim();

            // Saring ketat: Baris WAJIB kelas resmi (XII A-XII C), BUKAN kode soal Q01-Q25, dan BUKAN tester
            if (!CONFIG.CLASSES.includes(className) || /^Q\d+$/i.test(name) || !name || name.length < 2 || name === "Peserta" || /tester|penguji/i.test(name)) {
                return null;
            }

            const grade = parseFloat(cells[3]) || 0;
            const totalScore = parseFloat(cells[5]) || 0;
            const correctCount = parseInt(cells[6], 10) || 0;
            const durStr = String(cells[9] || "0m 0s");
            let durationSec = 1800;
            const mMatch = durStr.match(/(\d+)m/);
            const sMatch = durStr.match(/(\d+)s/);
            if (mMatch) durationSec = parseInt(mMatch[1], 10) * 60 + (sMatch ? parseInt(sMatch[1], 10) : 0);
            const ip = String(cells[12] || "").trim();

            return {
                id: `csv_res_${idx}_${Date.now()}`,
                timestamp: cells[11] || new Date().toISOString(),
                ip,
                name,
                className,
                absen,
                correctCount,
                academicGrade: grade,
                durationSec,
                totalScore,
                tabSwitches: (() => {
                    const raw = String(cells[10] || '');
                    const m = raw.match(/(\d+)x\s*Tab/i);
                    return m ? parseInt(m[1], 10) : (raw.includes('Tab') ? (parseInt(raw, 10) || 0) : 0);
                })(),
                answersJson: "{}"
            };
        }

        const legCsvName = String(cells[2] || "").trim();
        const legCsvClass = String(cells[3] || "").trim();
        if (!CONFIG.CLASSES.includes(legCsvClass) || /^Q\d+$/i.test(legCsvName) || !legCsvName || legCsvName.length < 2 || legCsvName === "Peserta" || /tester|penguji/i.test(legCsvName)) {
            return null;
        }

        return {
            id: `csv_${idx}_${Date.now()}`,
            timestamp: cells[0] || new Date().toISOString(),
            ip: String(cells[1] || "").trim(),
            name: legCsvName,
            className: legCsvClass,
            absen: parseInt(cells[4], 10) || 1,
            correctCount: parseInt(cells[5], 10) || 0,
            academicGrade: parseFloat(cells[6]) || 0,
            durationSec: parseInt(cells[7], 10) || 0,
            baseScore: parseInt(cells[8], 10) || 0,
            speedBonus: parseInt(cells[9], 10) || 0,
            totalScore: parseFloat(cells[10]) || 0,
            tabSwitches: parseInt(cells[11], 10) || 0,
            answersJson: cells[12] || "{}"
        };
    }
};

if (typeof module !== 'undefined') {
    module.exports = { SpreadsheetService };
}
