// ==========================================================================
// AAS FISIKA XII SMAN 78 - MANAJEMEN STATE SISTEM (CENTRAL STATE)
// ==========================================================================

const State = {
    // Alamat IP Klien
    clientIpAddress: "Mendeteksi...",

    // Data Peringkat & Kunci IP
    leaderboardRecords: [],
    ipLockRegistry: {},

    // Sesi Ujian Murid yang Sedang Berjalan
    activeSession: {
        name: "",
        className: "XII A",
        absen: 1,
        ip: "",
        startTimeMs: 0,
        remainingSeconds: CONFIG.EXAM_DURATION_SECONDS,
        timerInterval: null,
        questions: [],
        currentIndex: 0,
        selectedAnswers: {},
        doubtFlags: {},
        tabSwitches: 0
    },

    // Sesi Guru Administrator
    isTeacherLoggedIn: false,
    isAdminTriggered: false, // Terbuka lewat ?admin=1 atau 3x klik logo
    activeAdminSubTab: 'ctrl',

    // Status ujian dari server (Apps Script GET). Hanya di memori, TIDAK dipersist,
    // dan TIDAK pernah mengubah override lokal guru. Kedaluwarsa setelah CONFIG.SERVER_STATUS_TTL_MS.
    serverStatus: null, // { examIsOpen, allowReview|null, overrideMode|null, reviewOverrideMode|null, fetchedAt }

    setServerStatus(data) {
        this.serverStatus = {
            examIsOpen: !!data.examIsOpen,
            allowReview: typeof data.allowReview === 'boolean' ? data.allowReview : null,
            overrideMode: data.overrideMode || null,
            reviewOverrideMode: data.reviewOverrideMode || null,
            fetchedAt: Date.now()
        };
    },

    freshServerStatus() {
        const s = this.serverStatus;
        if (!s || !s.fetchedAt) return null;
        if (Date.now() - s.fetchedAt > CONFIG.SERVER_STATUS_TTL_MS) return null;
        return s;
    },

    // Konfigurasi Dinamis Ujian
    // Urutan prioritas (isOpen & allowReview):
    //   1. Override manual lokal guru (manual_open/manual_closed, manual_allowed/manual_locked)
    //   2. Status server segar (≤ 10 menit)
    //   3. Jadwal lokal (Utils: Rabu 06:30–16:00 WIB; pembahasan sesuai CONFIG.EXAM_DATE)
    // Mode 'auto' = tidak ada override lokal; memilih 'auto' kembali ke jadwal, tidak menimpa dengan status server.
    examConfig: {
        _isOpen: false,
        overrideMode: 'auto', // 'auto' | 'manual_open' | 'manual_closed'
        _allowReview: false,
        overrideReviewMode: 'auto', // 'auto' | 'manual_allowed' | 'manual_locked'
        get isOpen() {
            if (this.overrideMode === 'manual_open') return true;
            if (this.overrideMode === 'manual_closed') return false;
            const srv = State.freshServerStatus();
            if (srv) return srv.examIsOpen;
            if (typeof Utils !== 'undefined' && Utils.isWithinExamSchedule) {
                return Utils.isWithinExamSchedule();
            }
            return this._isOpen;
        },
        set isOpen(val) {
            this._isOpen = !!val;
            this.overrideMode = val ? 'manual_open' : 'manual_closed';
        },
        get allowReview() {
            if (this.overrideReviewMode === 'manual_allowed') return true;
            if (this.overrideReviewMode === 'manual_locked') return false;
            const srv = State.freshServerStatus();
            if (srv && typeof srv.allowReview === 'boolean') return srv.allowReview;
            if (typeof Utils !== 'undefined' && Utils.isReviewWindow) {
                return Utils.isReviewWindow();
            }
            return this._allowReview;
        },
        set allowReview(val) {
            this._allowReview = !!val;
            this.overrideReviewMode = val ? 'manual_allowed' : 'manual_locked';
        }
    },

    // Record yang sedang dibuka di Mode Review
    currentReviewRecord: null,

    // Fungsi Pembersih & Penyelaras Data (Mencegah Angka Hardcode / Data Usang 35 Soal)
    sanitizeRecord(r) {
        if (!r) return null;
        let correctCount = Number(r.correctCount) || 0;

        // Jika data lama dari era 35 butir soal, sesuaikan secara proporsional ke 30 butir
        if (correctCount > CONFIG.TOTAL_QUESTIONS) {
            correctCount = Math.min(CONFIG.TOTAL_QUESTIONS, Math.round((correctCount / 35) * CONFIG.TOTAL_QUESTIONS));
        }

        const durationSec = Math.min(CONFIG.EXAM_DURATION_SECONDS, Math.max(1, Number(r.durationSec) || 1800));
        // Skor murni: nilai akademik = benar ÷ 30 × 100 (tanpa bonus kecepatan)
        const academicGrade = Number(((correctCount / CONFIG.TOTAL_QUESTIONS) * 100).toFixed(1));

        return {
            ...r,
            correctCount,
            academicGrade,
            durationSec,
            totalScore: academicGrade
        };
    },

    // Persistence Functions
    load() {
        try {
            const rawRec = localStorage.getItem(CONFIG.STORAGE_KEYS.RECORDS);
            if (rawRec) {
                const parsed = JSON.parse(rawRec);
                if (Array.isArray(parsed)) {
                    this.leaderboardRecords = parsed
                        .map(r => this.sanitizeRecord(r))
                        .filter(r => r && CONFIG.CLASSES.includes(r.className) && !/^Q\d+$/i.test(r.name) && !/tester|penguji/i.test(r.name));
                }
            } else {
                this.leaderboardRecords = [];
            }

            const rawIp = localStorage.getItem(CONFIG.STORAGE_KEYS.IP_MAP);
            if (rawIp) {
                const parsedIp = JSON.parse(rawIp);
                const cleanIpMap = {};
                Object.keys(parsedIp || {}).forEach(k => {
                    const rec = this.sanitizeRecord(parsedIp[k]);
                    if (rec && CONFIG.CLASSES.includes(rec.className) && !/^Q\d+$/i.test(rec.name) && !/tester|penguji/i.test(rec.name)) {
                        cleanIpMap[k] = rec;
                    }
                });
                this.ipLockRegistry = cleanIpMap;
            } else {
                this.ipLockRegistry = {};
            }

            const savedWebhook = localStorage.getItem(CONFIG.STORAGE_KEYS.WEBHOOK) || CONFIG.DEFAULT_WEBHOOK_URL;
            if (savedWebhook) {
                const el = document.getElementById('input-webhook-url');
                if (el) el.value = savedWebhook;
            }

            const savedConfig = localStorage.getItem(CONFIG.STORAGE_KEYS.EXAM_CONFIG);
            if (savedConfig) {
                try {
                    const parsed = JSON.parse(savedConfig);
                    if (parsed.overrideMode) this.examConfig.overrideMode = parsed.overrideMode;
                    if (parsed.overrideReviewMode) this.examConfig.overrideReviewMode = parsed.overrideReviewMode;
                } catch (e) {}
            }

            const teacherSession = sessionStorage.getItem(CONFIG.STORAGE_KEYS.TEACHER_SESSION);
            if (teacherSession === '1') {
                this.isTeacherLoggedIn = true;
            }
        } catch (e) {
            console.error("Gagal membaca LocalStorage:", e);
        }
    },

    save() {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEYS.RECORDS, JSON.stringify(this.leaderboardRecords));
            localStorage.setItem(CONFIG.STORAGE_KEYS.IP_MAP, JSON.stringify(this.ipLockRegistry));
            // Hanya override lokal guru yang dipersist (bukan hasil jadwal/status server)
            localStorage.setItem(CONFIG.STORAGE_KEYS.EXAM_CONFIG, JSON.stringify({
                overrideMode: this.examConfig.overrideMode,
                overrideReviewMode: this.examConfig.overrideReviewMode
            }));
        } catch (e) {
            console.error("Gagal menyimpan ke LocalStorage:", e);
        }
    },

    findRecordByIp(ip) {
        if (!ip || ip === "Mendeteksi...") return null;
        if (this.ipLockRegistry[ip]) return this.ipLockRegistry[ip];
        return this.leaderboardRecords.find(r => String(r.ip).trim() === String(ip).trim()) || null;
    },

    // Kunci siswa = NAMA + KELAS + ABSEN (bukan IP: satu sekolah berbagi IP NAT
    // sehingga kunci IP justru salah mengunci siswa lain).
    // Normalisasi: trim, lowercase, spasi ganda -> satu. SAMA dengan identityKey_ di apps-script/Code.gs.
    identityKeyFor(name, className, absen) {
        return [
            String(name || '').trim().replace(/\s+/g, ' ').toLowerCase(),
            String(className || '').trim().toUpperCase(),
            String(parseInt(absen, 10) || 0)
        ].join('|||');
    },

    findRecordByIdentity(name, className, absen) {
        const key = this.identityKeyFor(name, className, absen);
        return this.leaderboardRecords.find(
            (r) => this.identityKeyFor(r.name, r.className, r.absen) === key
        ) || null;
    }
};

if (typeof module !== 'undefined') {
    module.exports = { State };
}
