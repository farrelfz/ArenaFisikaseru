// ==========================================================================
// AAS FISIKA XII SMAN 78 - MODUL ALUR UJIAN SISWA (EXAM CONTROLLER)
// ==========================================================================

const ExamModule = {
    _isSubmitting: false,

    init() {
        this._bindAntiCheat();
        this._bindQuestionProtection();
        this._bindKeyboardNavigation();
        this._bindBeforeUnload();
        this._bindIdentityWatcher();
        this._bindFullscreenGuard();
    },

    _bindBeforeUnload() {
        window.addEventListener('beforeunload', (e) => {
            if (State.activeSession && State.activeSession.startTimeMs > 0 && State.activeSession.remainingSeconds > 0 && !this._isSubmitting) {
                e.preventDefault();
                e.returnValue = 'Ujian sedang berlangsung! Progres jawaban Anda telah disimpan otomatis di perangkat.';
                return e.returnValue;
            }
        });
    },

    _bindKeyboardNavigation() {
        document.addEventListener('keydown', (e) => {
            const screen = document.getElementById('screen-active-exam');
            if (!screen || screen.classList.contains('hidden')) return;

            // Jangan tangkap jika sedang mengetik di input atau jika modal submit/login sedang terbuka
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
            const submitModal = document.getElementById('modal-submit-exam');
            if (submitModal && !submitModal.classList.contains('hidden')) return;
            // Pintasan dengan Ctrl/Cmd/Alt (mis. Ctrl+A) bukan pilihan jawaban
            if (e.ctrlKey || e.metaKey || e.altKey) return;

            const key = e.key.toLowerCase();
            if (key === 'a' || key === '1') this.pickOption(0);
            else if (key === 'b' || key === '2') this.pickOption(1);
            else if (key === 'c' || key === '3') this.pickOption(2);
            else if (key === 'd' || key === '4') this.pickOption(3);
            else if (key === 'e' || key === '5') this.pickOption(4);
            else if (key === 'r') this.toggleDoubt();
            else if (e.key === 'ArrowLeft') this.navigate(-1);
            else if (e.key === 'ArrowRight') this.navigate(1);
        });
    },

    async start(e) {
        if (e) e.preventDefault();

        // 1. Verifikasi Status Ujian dari Guru
        if (!State.examConfig.isOpen) {
            Utils.showToast("Pendaftaran ujian saat ini sedang DITUTUP oleh Guru / Administrator.", false);
            return;
        }

        // 2. Validasi Form Identitas
        const nameVal = document.getElementById('input-name').value.trim();
        const classVal = document.getElementById('input-class').value;
        const absenVal = parseInt(document.getElementById('input-absen').value, 10);

        if (!nameVal || !classVal || isNaN(absenVal) || absenVal < 1 || absenVal > 40) {
            Utils.showToast("Harap lengkapi Nama Lengkap, Kelas (XII A–C), dan No. Absen (1–40).", false);
            return;
        }

        // 3a. Sesi yang belum dikumpulkan di perangkat ini: pulihkan, JANGAN buat sesi baru
        const stored = this._readStoredSession();
        if (stored && stored.startTimeMs) {
            const sameIdentity = State.identityKeyFor(stored.name, stored.className, stored.absen) === State.identityKeyFor(nameVal, classVal, absenVal);
            if (!sameIdentity) {
                Utils.showToast(`Ada ujian yang belum selesai atas nama ${String(stored.name || 'peserta')} di perangkat ini`, false);
                return;
            }
            if (this.restoreActiveSession()) return;
        }

        // 3. Sekali-kerjakan berdasar IDENTITAS (nama+kelas+absen), bukan IP
        const existingRecord = State.findRecordByIdentity(nameVal, classVal, absenVal);
        if (existingRecord) {
            this.checkAndEnforceIpLockUI();
            Utils.showToast("Identitas siswa ini sudah tercatat menyelesaikan ujian.", false);
            this.openLockedReviewMode(existingRecord);
            return;
        }

        // 4. Layar penuh wajib (ala ExamView). Dipanggil langsung dari gestur klik "Mulai".
        //    API ada tapi ditolak = ujian tidak dimulai. API tidak ada (mis. iOS) = lanjut tanpa layar penuh.
        let lockdown = 'tanpa-fullscreen';
        if (CONFIG.ANTI_CHEAT.REQUIRE_FULLSCREEN && this._fullscreenSupported()) {
            try {
                await this._requestFullscreen();
                lockdown = 'fullscreen';
            } catch (err) {
                Utils.showToast("Ujian wajib dikerjakan dalam layar penuh. Izinkan layar penuh lalu tekan Mulai lagi.", false);
                return;
            }
        }

        // 5. Inisialisasi Sesi Ujian (Acak Soal & Opsi Pilihan)
        State.activeSession = {
            name: nameVal,
            className: classVal,
            absen: absenVal,
            ip: State.clientIpAddress,
            startTimeMs: Date.now(),
            remainingSeconds: CONFIG.EXAM_DURATION_SECONDS,
            timerInterval: null,
            questions: this._buildShuffledQuestions(),
            currentIndex: 0,
            selectedAnswers: {},
            doubtFlags: {},
            tabSwitches: 0,
            lockdown,
            autoSubmitReason: null
        };
        this._autoSubmitting = false;
        this._lastViolationAt = 0;
        this._isSubmitting = false;
        this._printScreenAt = 0;

        this.saveActiveSession();

        // 5. Alihkan Tampilan ke Layar Ujian
        document.getElementById('screen-lobby').classList.add('hidden');
        document.getElementById('screen-review').classList.add('hidden');
        document.getElementById('screen-active-exam').classList.remove('hidden');

        document.getElementById('exam-hud-name').textContent = State.activeSession.name;
        document.getElementById('exam-hud-class').textContent = `${State.activeSession.className} • #${String(State.activeSession.absen).padStart(2, '0')}`;
        document.getElementById('exam-hud-ip').textContent = `Sesi Aktif • Terverifikasi`;

        const cheatPill = document.getElementById('exam-hud-cheat-pill');
        const cheatCount = document.getElementById('exam-hud-cheat-count');
        if (cheatPill && cheatCount) {
            cheatPill.classList.remove('hidden');
            const st = this._getAntiCheatStatus(0);
            cheatCount.textContent = st.statusLabel;
            cheatCount.className = st.badgeClass;
        }

        this._updateWatermark();
        this._setQuestionBlur(false);
        this._startTimer();
        this.renderQuestion(0);
        this.renderPalette();
    },

    renderQuestion(index) {
        if (!State.activeSession.questions || !State.activeSession.questions[index]) return;
        State.activeSession.currentIndex = index;
        const q = State.activeSession.questions[index];

        document.getElementById('q-current-number').textContent = index + 1;
        document.getElementById('q-topic-badge').textContent = q.topic;
        document.getElementById('q-stem-text').innerHTML = q.question;

        const isDoubt = !!State.activeSession.doubtFlags[index];
        const answered = this.isAnswered(q, State.activeSession.selectedAnswers[index]);
        const statusBadge = document.getElementById('q-status-badge');
        if (statusBadge) {
            if (isDoubt) {
                statusBadge.className = "edu-badge font-mono text-[10px] bg-amber-50 text-amber-800 border-amber-300 font-bold";
                statusBadge.textContent = "Ditandai Ragu";
            } else if (answered) {
                statusBadge.className = "edu-badge font-mono text-[10px] bg-emerald-50 text-emerald-800 border-emerald-300 font-bold";
                statusBadge.textContent = "Sudah Dijawab";
            } else {
                statusBadge.className = "edu-badge font-mono text-[10px] bg-slate-100 text-slate-600 border-slate-200";
                statusBadge.textContent = "Belum Dijawab";
            }
        }

        const diagramBox = document.getElementById('q-diagram-container');
        if (q.diagram) {
            diagramBox.innerHTML = q.diagram;
            diagramBox.classList.remove('hidden');
        } else {
            diagramBox.innerHTML = "";
            diagramBox.classList.add('hidden');
        }

        // Render Input Jawaban per tipe soal (pg, pgk, bs, mj)
        const optionsContainer = document.getElementById('q-options-container');
        optionsContainer.innerHTML = this._renderAnswerInput(q, State.activeSession.selectedAnswers[index]);

        // Tombol Ragu-Ragu
        const doubtBtn = document.getElementById('btn-doubt-toggle');
        if (doubtBtn) {
            if (isDoubt) {
                doubtBtn.className = "px-3.5 py-2 text-xs font-semibold rounded-md border border-amber-300 bg-amber-50 text-amber-800 flex items-center gap-1.5";
                doubtBtn.innerHTML = `<i data-lucide="check-square" class="w-3.5 h-3.5 text-amber-600"></i><span>Ditandai Ragu-Ragu</span>`;
            } else {
                doubtBtn.className = "edu-btn-secondary px-3.5 py-2 text-xs flex items-center gap-1.5";
                doubtBtn.innerHTML = `<i data-lucide="square" class="w-3.5 h-3.5 text-slate-400"></i><span>Tandai Ragu-Ragu</span>`;
            }
        }

        // Navigasi Prev/Next
        const prevBtn = document.getElementById('btn-prev-question');
        const nextBtn = document.getElementById('btn-next-question');
        if (prevBtn) prevBtn.disabled = index === 0;
        if (nextBtn) {
            if (index === CONFIG.TOTAL_QUESTIONS - 1) {
                nextBtn.innerHTML = `<span>Review Akhir</span><i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>`;
            } else {
                nextBtn.innerHTML = `<span>Soal Berikutnya</span><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>`;
            }
        }

        this.renderPalette();
        this._updateAnsweredCount();
        if (typeof lucide !== 'undefined') lucide.createIcons();
    },

    // ---------------------------------------------------------------------
    // HELPER TIPE SOAL: pg (pilihan ganda), pgk (3 pernyataan benar),
    // bs (benar/salah per pernyataan), mj (menjodohkan premis ke pilihan)
    // ---------------------------------------------------------------------
    OPTION_LETTERS: ['A', 'B', 'C', 'D', 'E'],

    // Bentuk jawaban: pg = angka; pgk = array indeks (tepat 3); bs = array 3 boolean;
    // mj = array indeks pilihan per premis. Soal terisi sebagian = belum terjawab.
    isAnswered(q, ans) {
        if (!q) return false;
        if (q.type === 'pgk') return Array.isArray(ans) && ans.length === 3;
        if (q.type === 'bs') return Array.isArray(ans) && ans.length === q.statements.length && ans.every(v => typeof v === 'boolean');
        if (q.type === 'mj') return Array.isArray(ans) && ans.length === q.premises.length && ans.every(v => Number.isInteger(v));
        return typeof ans === 'number' && Number.isInteger(ans);
    },

    _countAnswered() {
        const s = State.activeSession;
        return s.questions.reduce((n, q, idx) => n + (this.isAnswered(q, s.selectedAnswers[idx]) ? 1 : 0), 0);
    },

    // Penilaian dikotomis per butir (sesuai tipe). Dipakai untuk skor dan pembahasan.
    gradeAnswer(q, ans) {
        if (!this.isAnswered(q, ans)) return false;
        if (q.type === 'pgk') {
            if (!Array.isArray(q.correctSet) || q.correctSet.length !== ans.length) return false;
            const want = [...q.correctSet].sort((a, b) => a - b);
            const got = [...ans].sort((a, b) => a - b);
            return want.every((v, i) => v === got[i]);
        }
        if (q.type === 'bs') {
            return Array.isArray(q.correctBools) && q.correctBools.length === ans.length && ans.every((v, i) => v === q.correctBools[i]);
        }
        if (q.type === 'mj') {
            return Array.isArray(q.correctPairs) && q.correctPairs.length === ans.length && ans.every((v, i) => v === q.correctPairs[i]);
        }
        return q.correctIndex === ans;
    },

    // Ringkasan teks kunci/jawaban (ringkas, dipakai answersJson, pembahasan, dan ekspor)
    formatChosenText(q, ans) {
        if (ans === undefined || ans === null) return null;
        if (q.type === 'pgk') {
            if (!Array.isArray(ans) || ans.length === 0) return null;
            return 'Pernyataan ' + [...ans].sort((a, b) => a - b).map(i => i + 1).join(', ');
        }
        if (q.type === 'bs') {
            if (!Array.isArray(ans) || !ans.some(v => typeof v === 'boolean')) return null;
            return ans.map(v => v === true ? 'B' : v === false ? 'S' : '?').join(' – ');
        }
        if (q.type === 'mj') {
            if (!Array.isArray(ans) || !ans.some(v => Number.isInteger(v))) return null;
            return ans.map((c, i) => `${i + 1}→${Number.isInteger(c) ? this.OPTION_LETTERS[c] : '?'}`).join(', ');
        }
        return q.options && q.options[ans] !== undefined ? q.options[ans] : null;
    },

    formatCorrectText(q) {
        if (q.type === 'pgk') {
            return Array.isArray(q.correctSet) ? 'Pernyataan ' + [...q.correctSet].sort((a, b) => a - b).map(i => i + 1).join(', ') : '';
        }
        if (q.type === 'bs') {
            return Array.isArray(q.correctBools) ? q.correctBools.map(v => v ? 'B' : 'S').join(' – ') : '';
        }
        if (q.type === 'mj') {
            return Array.isArray(q.correctPairs) ? q.correctPairs.map((c, i) => `${i + 1}→${this.OPTION_LETTERS[c]}`).join(', ') : '';
        }
        return q.options && q.options[q.correctIndex] !== undefined ? q.options[q.correctIndex] : '';
    },

    // Hapus markup HTML (sub/sup dibaca sebagai ^ dan _) untuk ekspor teks biasa
    plainText(html) {
        return String(html || '')
            .replace(/<sup>(.*?)<\/sup>/g, '^$1')
            .replace(/<sub>(.*?)<\/sub>/g, '_$1')
            .replace(/<[^>]*>/g, '');
    },

    // Teks pertanyaan + pernyataan/premis untuk tipe non-pg (ekspor)
    formatItemPlain(q) {
        if (q.type === 'pgk') return q.statements.map((t, i) => `${i + 1}. ${this.plainText(t)}`).join('\n');
        if (q.type === 'bs') return q.statements.map((t, i) => `${i + 1}. ${this.plainText(t)}`).join('\n');
        if (q.type === 'mj') {
            const prem = q.premises.map((t, i) => `${i + 1}. ${this.plainText(t)}`).join('\n');
            const ch = q.choices.map((t, i) => `${this.OPTION_LETTERS[i]}. ${this.plainText(t)}`).join('\n');
            return `Premis:\n${prem}\nPilihan:\n${ch}`;
        }
        return '';
    },

    // Kunci jawaban sesi disimpan terenkode di _v: "id:<json kunci>:<poin>" (base64)
    _withKey(q) {
        const keyed = { ...q };
        let key = null;
        try {
            const decoded = (typeof atob !== 'undefined') ? atob(q._v) : Buffer.from(q._v, 'base64').toString();
            const parts = decoded.split(':');
            key = JSON.parse(parts.slice(1, -1).join(':'));
        } catch (e) {
            key = null;
        }
        if (key === null) return keyed;
        if (q.type === 'pgk') keyed.correctSet = key;
        else if (q.type === 'bs') keyed.correctBools = key;
        else if (q.type === 'mj') keyed.correctPairs = key;
        else keyed.correctIndex = key;
        return keyed;
    },

    // Menilai seluruh sesi (q sudah berkunci). Mengembalikan jumlah benar & detail per butir.
    scoreAnswers(keyedQuestions, selectedAnswers) {
        let correctCount = 0;
        const perQuestionDetail = {};
        keyedQuestions.forEach((q, idx) => {
            const ans = selectedAnswers[idx];
            const isCorrect = this.gradeAnswer(q, ans);
            if (isCorrect) correctCount += 1;
            perQuestionDetail[q.id] = {
                isCorrect,
                chosenText: this.formatChosenText(q, ans),
                correctText: this.formatCorrectText(q)
            };
        });
        return { correctCount, perQuestionDetail };
    },

    _currentQ() {
        const s = State.activeSession;
        return s && s.questions ? s.questions[s.currentIndex] : null;
    },

    _commitAnswer(curIdx) {
        this.renderQuestion(curIdx);
        this._updateAnsweredCount();
        this.saveActiveSession();
    },

    // Tombol keyboard 1–5 / a–e: pg memilih opsi, pgk mencentang pernyataan
    pickOption(optIdx) {
        if (this._inputLocked()) return;
        const q = this._currentQ();
        if (!q) return;
        if (q.type === 'pgk') this.toggleStatement(optIdx);
        else if (!q.type || q.type === 'pg') this.selectOption(optIdx);
    },

    selectOption(optIdx) {
        if (this._inputLocked()) return;
        const curIdx = State.activeSession.currentIndex;
        const q = State.activeSession.questions[curIdx];
        if (!q || (q.type && q.type !== 'pg')) return;
        State.activeSession.selectedAnswers[curIdx] = optIdx;
        this._commitAnswer(curIdx);
    },

    toggleStatement(i) {
        if (this._inputLocked()) return;
        const s = State.activeSession;
        const curIdx = s.currentIndex;
        const q = s.questions[curIdx];
        if (!q || q.type !== 'pgk') return;
        const cur = Array.isArray(s.selectedAnswers[curIdx]) ? [...s.selectedAnswers[curIdx]] : [];
        const pos = cur.indexOf(i);
        if (pos >= 0) {
            cur.splice(pos, 1);
        } else if (cur.length >= 3) {
            Utils.showToast("Pilih tepat 3 pernyataan. Batalkan salah satu pilihan untuk mengganti.", false);
            return;
        } else {
            cur.push(i);
        }
        s.selectedAnswers[curIdx] = cur.sort((a, b) => a - b);
        this._commitAnswer(curIdx);
    },

    setBoolean(i, val) {
        if (this._inputLocked()) return;
        const s = State.activeSession;
        const curIdx = s.currentIndex;
        const q = s.questions[curIdx];
        if (!q || q.type !== 'bs') return;
        const cur = Array.isArray(s.selectedAnswers[curIdx]) ? [...s.selectedAnswers[curIdx]] : new Array(q.statements.length).fill(null);
        cur[i] = !!val;
        s.selectedAnswers[curIdx] = cur;
        this._commitAnswer(curIdx);
    },

    setMatch(premiseIdx, choiceIdx) {
        if (this._inputLocked()) return;
        const s = State.activeSession;
        const curIdx = s.currentIndex;
        const q = s.questions[curIdx];
        if (!q || q.type !== 'mj') return;
        const cur = Array.isArray(s.selectedAnswers[curIdx]) ? [...s.selectedAnswers[curIdx]] : new Array(q.premises.length).fill(null);
        cur[premiseIdx] = choiceIdx;
        s.selectedAnswers[curIdx] = cur;
        this._commitAnswer(curIdx);
    },

    // Render input jawaban sesuai tipe ke dalam q-options-container
    _renderAnswerInput(q, ans) {
        const L = this.OPTION_LETTERS;
        if (q.type === 'pgk') {
            const chosen = Array.isArray(ans) ? ans : [];
            const cards = q.statements.map((txt, i) => {
                const on = chosen.includes(i);
                return `
                <div onclick="ExamModule.toggleStatement(${i})" class="exam-option-card group p-3.5 sm:p-4 flex items-start gap-3.5 ${on ? 'selected' : ''}">
                    <div class="w-5 h-5 mt-0.5 rounded border flex items-center justify-center text-[11px] font-bold shrink-0 ${on ? 'bg-blue-800 border-blue-800 text-white' : 'bg-white border-slate-400 group-hover:border-blue-500'}">${on ? '✓' : ''}</div>
                    <div class="text-sm text-slate-900 pt-0.5 leading-relaxed font-medium min-w-0"><span class="font-mono font-bold mr-1">${i + 1}.</span>${txt}</div>
                </div>`;
            }).join('');
            return `
                <div class="text-xs font-mono font-semibold text-slate-600 pb-1">Pilih 3 pernyataan yang benar (${chosen.length}/3)</div>
                ${cards}`;
        }
        if (q.type === 'bs') {
            const vals = Array.isArray(ans) ? ans : [];
            const btn = (i, val, label) => {
                const on = vals[i] === val;
                const cls = on
                    ? (val ? 'bg-emerald-700 border-emerald-700 text-white' : 'bg-rose-600 border-rose-600 text-white')
                    : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400 hover:bg-blue-50';
                return `<button type="button" onclick="ExamModule.setBoolean(${i}, ${val})" aria-pressed="${on}" class="px-4 py-1.5 rounded-md text-xs font-bold border transition ${cls}">${label}</button>`;
            };
            const rows = q.statements.map((txt, i) => `
                <div class="p-3.5 sm:p-4 rounded-lg border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="text-sm text-slate-900 leading-relaxed font-medium"><span class="font-mono font-bold mr-1">${i + 1}.</span>${txt}</div>
                    <div class="flex gap-2 shrink-0">${btn(i, true, 'Benar')}${btn(i, false, 'Salah')}</div>
                </div>`).join('');
            return `
                <div class="text-xs font-mono font-semibold text-slate-600 pb-1">Tentukan Benar atau Salah untuk setiap pernyataan</div>
                <div class="space-y-2.5">${rows}</div>`;
        }
        if (q.type === 'mj') {
            const pairs = Array.isArray(ans) ? ans : [];
            const choiceList = q.choices.map((txt, c) => `
                <div class="flex items-start gap-2 text-sm"><span class="font-mono font-bold text-blue-900 w-6 shrink-0">${L[c]}.</span><span class="text-slate-800">${txt}</span></div>`).join('');
            const premRows = q.premises.map((txt, p) => {
                const btns = L.map((letter, c) => {
                    const on = pairs[p] === c;
                    const cls = on ? 'bg-blue-800 border-blue-800 text-white' : 'bg-white border-slate-300 text-slate-700 hover:border-blue-400 hover:bg-blue-50';
                    return `<button type="button" onclick="ExamModule.setMatch(${p}, ${c})" aria-pressed="${on}" class="w-9 h-9 rounded-md text-xs font-mono font-bold border transition ${cls}">${letter}</button>`;
                }).join('');
                return `
                <div class="p-3.5 rounded-lg border border-slate-200 bg-white space-y-2.5">
                    <div class="text-sm font-semibold text-slate-900"><span class="font-mono font-bold mr-1">${p + 1}.</span>${txt}</div>
                    <div class="flex flex-wrap gap-1.5">${btns}</div>
                </div>`;
            }).join('');
            return `
                <div class="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <div class="text-xs font-mono font-semibold text-slate-600 mb-1">Daftar Pilihan Jawaban</div>
                    ${choiceList}
                </div>
                <div class="text-xs font-mono font-semibold text-slate-600 pt-1">Jodohkan setiap premis dengan satu pilihan (A–E)</div>
                <div class="space-y-2.5">${premRows}</div>`;
        }
        // pg: kartu opsi
        const selectedIdx = ans;
        return q.options.map((optText, optIdx) => {
            const isSelected = selectedIdx === optIdx;
            return `
                <div onclick="ExamModule.selectOption(${optIdx})" class="exam-option-card group p-3.5 sm:p-4 flex items-start justify-between gap-3 ${isSelected ? 'selected' : ''}">
                    <div class="flex items-start gap-3.5 min-w-0">
                        <div class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold shrink-0 transition ${isSelected ? 'bg-blue-800 text-white shadow-sm' : 'bg-slate-100 text-slate-700 border border-slate-300 group-hover:border-blue-400 group-hover:bg-blue-50'}">
                            ${L[optIdx]}
                        </div>
                        <div class="text-sm text-slate-900 pt-0.5 leading-relaxed font-medium">
                            ${optText}
                        </div>
                    </div>
                    <span class="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${isSelected ? 'bg-blue-100 text-blue-900 border border-blue-300' : 'bg-slate-50 text-slate-400 border border-slate-200 group-hover:text-blue-600'} shrink-0 ml-2">
                        [${L[optIdx]}]
                    </span>
                </div>
            `;
        }).join('');
    },

    toggleDoubt() {
        if (this._inputLocked()) return;
        const curIdx = State.activeSession.currentIndex;
        State.activeSession.doubtFlags[curIdx] = !State.activeSession.doubtFlags[curIdx];
        this.renderQuestion(curIdx);
        this.saveActiveSession();
    },

    navigate(delta) {
        if (this._inputLocked()) return;
        const newIdx = State.activeSession.currentIndex + delta;
        if (newIdx >= 0 && newIdx < CONFIG.TOTAL_QUESTIONS) {
            this.renderQuestion(newIdx);
            this.saveActiveSession();
        } else if (newIdx >= CONFIG.TOTAL_QUESTIONS) {
            this.openSubmitModal();
        }
    },

    // Lompat ke soal dari palet (ditolak saat layar penuh wajib tidak aktif)
    jumpTo(idx) {
        if (this._inputLocked()) return;
        this.renderQuestion(idx);
        this.saveActiveSession();
    },

    // Jawab/navigasi ditolak bila ujian tidak aktif, sudah dikumpulkan, atau layar penuh wajib sedang tidak aktif
    _inputLocked() {
        if (!this._examActive() || this._isSubmitting) return true;
        if (State.activeSession.lockdown !== 'fullscreen') return false;
        const guard = document.getElementById('exam-fullscreen-guard');
        const overlayShown = !!guard && guard.style.display === 'flex';
        return overlayShown || !this._isFullscreen();
    },

    renderPalette() {
        const grid = document.getElementById('exam-palette-grid');
        if (!grid || !State.activeSession.questions) return;

        grid.innerHTML = State.activeSession.questions.map((_, idx) => {
            const isCurrent = State.activeSession.currentIndex === idx;
            const answered = this.isAnswered(State.activeSession.questions[idx], State.activeSession.selectedAnswers[idx]);
            const isDoubt = !!State.activeSession.doubtFlags[idx];

            let stateClass = "";
            if (isDoubt) stateClass = "doubt";
            else if (answered) stateClass = "answered";
            if (isCurrent) stateClass += " active";

            return `
                <button type="button" onclick="ExamModule.jumpTo(${idx})" class="palette-btn ${stateClass}" title="Soal #${idx + 1}">
                    ${idx + 1}
                </button>
            `;
        }).join('');
    },

    openSubmitModal() {
        if (this._inputLocked()) return;
        const answeredCount = this._countAnswered();
        const unanswered = CONFIG.TOTAL_QUESTIONS - answeredCount;
        const summaryEl = document.getElementById('modal-submit-summary');

        if (unanswered > 0) {
            summaryEl.innerHTML = `Anda telah menjawab <strong>${answeredCount} dari ${CONFIG.TOTAL_QUESTIONS} butir soal</strong> (masih terdapat <strong class="text-amber-700">${unanswered} butir soal belum dijawab</strong>). Yakin ingin menyelesaikan ujian sekarang? Sesi ujian gawai Anda akan langsung diselesaikan dan hasil evaluasi dikirimkan.`;
        } else {
            summaryEl.innerHTML = `Seluruh <strong>${CONFIG.TOTAL_QUESTIONS} butir soal telah dijawab lengkap</strong>. Setelah dikumpulkan, sesi ujian gawai Anda akan diselesaikan dan hasil evaluasi langsung dikirimkan ke sistem.`;
        }

        document.getElementById('modal-submit-exam').classList.remove('hidden');
        document.getElementById('modal-submit-exam').classList.add('flex');
    },

    closeSubmitModal() {
        const m = document.getElementById('modal-submit-exam');
        if (m) {
            m.classList.add('hidden');
            m.classList.remove('flex');
        }
    },

    async finalizeSubmit() {
        // Guard sekali-jalan: timer habis, batas pelanggaran, dan klik manual tidak boleh mengumpulkan dua kali
        if (this._isSubmitting || !State.activeSession || !State.activeSession.startTimeMs) return;
        this._isSubmitting = true;
        this.closeSubmitModal();
        clearInterval(State.activeSession.timerInterval);

        const durationSec = Math.max(1, CONFIG.EXAM_DURATION_SECONDS - State.activeSession.remainingSeconds);

        const keyed = State.activeSession.questions.map(q => this._withKey(q));
        const { correctCount, perQuestionDetail } = this.scoreAnswers(keyed, State.activeSession.selectedAnswers);

        // Skor murni (tanpa bonus kecepatan): nilai akademik = benar ÷ 30 × 100, maks 100
        const academicGrade = Number(((correctCount / CONFIG.TOTAL_QUESTIONS) * 100).toFixed(1));
        const totalScore = academicGrade;

        const completedRecord = {
            id: `sman78_${State.activeSession.className.replace(/\s+/g, '')}_${State.activeSession.absen}_${Date.now()}`,
            timestamp: new Date().toISOString(),
            ip: State.activeSession.ip,
            name: State.activeSession.name,
            className: State.activeSession.className,
            absen: State.activeSession.absen,
            correctCount,
            academicGrade,
            durationSec,
            totalScore,
            tabSwitches: State.activeSession.tabSwitches || 0,
            lockdown: State.activeSession.lockdown || 'tanpa-fullscreen',
            autoSubmitReason: State.activeSession.autoSubmitReason || null,
            answersJson: JSON.stringify(perQuestionDetail)
        };

        // 1. Simpan lokal dulu: pushRecord menulis State & penyimpanan lokal secara sinkron sebelum await jaringan
        const pending = SpreadsheetService.pushRecord(completedRecord);
        // 2. Tandai selesai: sesi tersimpan dihapus, blok dilepas. _isSubmitting tetap true (jawaban terkunci)
        this.clearActiveSession();
        this._releaseLockdown();
        // 3. Tampilkan hasil segera; pengiriman ke spreadsheet berjalan di latar (tidak memblokir UI)
        this.checkAndEnforceIpLockUI();
        this.openReviewScreen(completedRecord);
        pending.catch((err) => {
            console.error("Gagal mengirim hasil ujian:", err);
            try { SpreadsheetService.enqueuePending(completedRecord); } catch (e) {}
            Utils.showToast("Tersimpan di perangkat. Pengiriman ke Spreadsheet akan dicoba ulang otomatis.", false);
        });
    },

    // Batas pelanggaran tercapai: kumpul otomatis lewat jalur finalizeSubmit (tanpa konfirmasi)
    _autoSubmit(reason) {
        if (this._autoSubmitting || this._isSubmitting || !State.activeSession) return;
        this._autoSubmitting = true;
        State.activeSession.autoSubmitReason = reason;
        Utils.showToast("Batas pelanggaran tercapai. Jawaban Anda dikumpulkan otomatis.", false);
        this.finalizeSubmit();
    },

    // Lepas semua blok setelah ujian selesai: layar penuh, overlay, dan blur
    _releaseLockdown() {
        // Tandai sesi selesai lebih dulu: layar ujian tidak lagi aktif, event fullscreen susulan diabaikan
        if (State.activeSession) State.activeSession.startTimeMs = 0;
        const panel = document.getElementById('exam-question-panel');
        if (panel) panel.classList.remove('exam-focus-lost');
        this._hideFullscreenGuard();
        if (this._isFullscreen()) this._exitFullscreen();
    },

    // Sesi tersimpan di localStorage (null bila tidak ada / rusak)
    _readStoredSession() {
        try {
            const raw = localStorage.getItem(CONFIG.STORAGE_KEYS.ACTIVE_SESSION);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    },

    // Identitas dari form lobi (null bila belum lengkap)
    _readFormIdentity() {
        const nameEl = document.getElementById('input-name');
        const classEl = document.getElementById('input-class');
        const absenEl = document.getElementById('input-absen');
        if (!nameEl || !classEl || !absenEl) return null;
        const name = nameEl.value.trim();
        const className = classEl.value;
        const absen = parseInt(absenEl.value, 10);
        if (!name || !className || isNaN(absen)) return null;
        return { name, className, absen };
    },

    _lockedRecordFromForm() {
        const id = this._readFormIdentity();
        return id ? State.findRecordByIdentity(id.name, id.className, id.absen) : null;
    },

    _bindIdentityWatcher() {
        const form = document.getElementById('exam-start-form');
        if (!form) return;
        form.addEventListener('input', () => this.checkAndEnforceIpLockUI());
        form.addEventListener('change', () => this.checkAndEnforceIpLockUI());
    },

    // Kunci UI berdasarkan identitas di form (nama+kelas+absen). Saat init form kosong = tidak terkunci.
    checkAndEnforceIpLockUI() {
        const lockedRecord = this._lockedRecordFromForm();
        const lockedBanner = document.getElementById('ip-locked-banner');
        const ipDot = document.getElementById('ip-status-dot');
        const ipText = document.getElementById('ip-status-text');
        const startBtn = document.getElementById('btn-start-exam');

        if (lockedRecord) {
            if (lockedBanner) lockedBanner.classList.remove('hidden');
            document.getElementById('locked-ip-text').textContent = lockedRecord.ip || '';
            document.getElementById('locked-student-name').textContent = lockedRecord.name;
            document.getElementById('locked-student-class').textContent = lockedRecord.className;
            document.getElementById('locked-student-absen').textContent = lockedRecord.absen;
            document.getElementById('locked-student-score').textContent = Utils.formatGrade(lockedRecord.totalScore);

            // Hanya tombol Mulai yang dikunci; isian form tetap bisa diubah agar tidak salah kunci
            if (startBtn) startBtn.disabled = true;
            if (ipDot) ipDot.className = "w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse";
            if (ipText) {
                ipText.textContent = "Sesi Selesai (Terkunci)";
                ipText.className = "font-medium text-amber-700";
            }
        } else {
            if (lockedBanner) lockedBanner.classList.add('hidden');
            if (startBtn) startBtn.disabled = false;
            if (ipDot) ipDot.className = "w-2.5 h-2.5 rounded-full bg-emerald-500";
            if (ipText) {
                ipText.textContent = "Sistem Siap";
                ipText.className = "font-medium text-slate-700";
            }
        }
    },

    openLockedReviewMode(record) {
        const lockedRec = record || this._lockedRecordFromForm();
        if (!lockedRec) {
            Utils.showToast("Belum ada data pengerjaan yang tercatat untuk identitas ini.", false);
            return;
        }
        this.openReviewScreen(lockedRec);
    },

    openReviewScreen(record) {
        State.currentReviewRecord = record;

        document.getElementById('screen-lobby').classList.add('hidden');
        document.getElementById('screen-active-exam').classList.add('hidden');
        document.getElementById('screen-review').classList.remove('hidden');

        document.getElementById('review-student-name').textContent = record.name;
        document.getElementById('review-student-meta').textContent = `${record.className} • No. Absen ${record.absen}`;

        document.getElementById('review-academic-grade').textContent = Utils.formatGrade(record.academicGrade);
        document.getElementById('review-correct-count').textContent = `${record.correctCount} / ${CONFIG.TOTAL_QUESTIONS}`;
        document.getElementById('review-total-score').textContent = Utils.formatGrade(record.totalScore);

        const durationMins = Math.floor((record.durationSec || 0) / 60);
        const durationSecs = (record.durationSec || 0) % 60;
        document.getElementById('review-duration-text').textContent = `${durationMins}m ${durationSecs}s`;

        const kkmStatus = document.getElementById('review-kkm-status');
        if (record.academicGrade >= CONFIG.ACADEMIC_KKM) {
            kkmStatus.className = "edu-badge edu-badge-green font-semibold";
            kkmStatus.textContent = "Tuntas KKM (≥75)";
        } else {
            kkmStatus.className = "edu-badge edu-badge-amber font-semibold";
            kkmStatus.textContent = "Remedial (<75)";
        }

        this._renderReviewQuestions(record);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    backToLobbyFromReview() {
        document.getElementById('screen-review').classList.add('hidden');
        document.getElementById('screen-lobby').classList.remove('hidden');
        this.checkAndEnforceIpLockUI();
    },

    _renderReviewQuestions(record) {
        const container = document.getElementById('review-questions-list');
        const lockedNotice = document.getElementById('review-locked-notice');

        // Jika Guru mengunci pembahasan
        if (!State.examConfig.allowReview && !State.isTeacherLoggedIn) {
            container.innerHTML = "";
            if (lockedNotice) lockedNotice.classList.remove('hidden');
            return;
        }

        if (lockedNotice) lockedNotice.classList.add('hidden');

        let answersMap = {};
        try {
            answersMap = JSON.parse(record.answersJson || "{}");
        } catch (e) {}

        container.innerHTML = MASTER_QUESTIONS.map((q, idx) => {
            const detail = answersMap[q.id] || { isCorrect: false, chosenText: "(Tidak dijawab)", correctText: this.formatCorrectText(q) };
            const isCorrect = detail.isCorrect;

            return `
                <div class="edu-card p-5 space-y-3.5 border-l-4 ${isCorrect ? 'border-l-emerald-600' : 'border-l-rose-500'}">
                    <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div class="flex items-center gap-2">
                            <span class="font-mono font-bold text-xs px-2 py-0.5 rounded ${isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">
                                Soal #${idx + 1}
                            </span>
                            <span class="text-xs font-semibold text-slate-700">${q.topic}</span>
                        </div>
                        <span class="text-xs font-bold ${isCorrect ? 'text-emerald-700' : 'text-rose-700'}">
                            ${isCorrect ? '✓ Jawaban Tepat' : '✕ Belum Tepat'}
                        </span>
                    </div>

                    <div class="text-sm text-slate-800 leading-relaxed font-medium">
                        ${q.question}
                    </div>

                    ${q.diagram ? `<div class="p-2 bg-slate-50 rounded border border-slate-200 flex justify-center">${q.diagram}</div>` : ''}

                    ${this._renderReviewItems(q)}

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div class="p-2.5 rounded bg-slate-50 border border-slate-200">
                            <div class="text-slate-500 font-semibold mb-0.5">Jawaban Siswa:</div>
                            <div class="font-medium ${isCorrect ? 'text-emerald-800' : 'text-rose-800'}">${detail.chosenText || '(Kosong)'}</div>
                        </div>
                        <div class="p-2.5 rounded bg-emerald-50 border border-emerald-200">
                            <div class="text-emerald-700 font-semibold mb-0.5">Kunci Jawaban yang Benar:</div>
                            <div class="font-medium text-emerald-950">${detail.correctText}</div>
                        </div>
                    </div>

                    <div class="p-3 rounded-md bg-blue-50/60 border border-blue-200 text-xs text-slate-700 space-y-1">
                        <div class="font-bold text-blue-900 flex items-center gap-1.5">
                            <i data-lucide="info" class="w-3.5 h-3.5 text-blue-700"></i>
                            <span>Penjelasan Fisika & Pembahasan:</span>
                        </div>
                        <p class="leading-relaxed text-slate-700">${q.explanation}</p>
                    </div>
                </div>
            `;
        }).join('');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    },

    // Pembahasan per butir (mode review): pernyataan/premis + pilihan, tandai yang benar
    _renderReviewItems(q) {
        const L = this.OPTION_LETTERS;
        const row = (label, text, mark) => `
            <div class="flex items-start gap-2 text-xs"><span class="font-mono font-bold text-slate-600 w-5 shrink-0">${label}</span><span class="${mark ? 'text-emerald-800 font-semibold' : 'text-slate-700'}">${text}${mark ? ' ✓' : ''}</span></div>`;
        if (q.type === 'pgk') {
            return `<div class="p-2.5 rounded bg-slate-50 border border-slate-200 space-y-1.5">${q.statements.map((t, i) => row(`${i + 1}.`, t, q.correctSet.includes(i))).join('')}</div>`;
        }
        if (q.type === 'bs') {
            return `<div class="p-2.5 rounded bg-slate-50 border border-slate-200 space-y-1.5">${q.statements.map((t, i) => row(`${i + 1}.`, `${t} <b>(${q.correctBools[i] ? 'Benar' : 'Salah'})</b>`, false)).join('')}</div>`;
        }
        if (q.type === 'mj') {
            const prem = q.premises.map((t, p) => row(`${p + 1}.`, `${t} → <b>${L[q.correctPairs[p]]}</b>`, false)).join('');
            const ch = q.choices.map((t, c) => row(`${L[c]}.`, t, false)).join('');
            return `<div class="p-2.5 rounded bg-slate-50 border border-slate-200 space-y-1.5">${prem}<div class="pt-1.5 border-t border-slate-200 space-y-1.5">${ch}</div></div>`;
        }
        return '';
    },

    _buildShuffledQuestions() {
        const shuffledQuestions = Utils.shuffleArray(MASTER_QUESTIONS);
        return shuffledQuestions.map(q => {
            const type = q.type || 'pg';
            const out = {};
            let key;
            if (type === 'pg') {
                // Hanya opsi pg yang diacak; kunci dihitung ulang sesuai urutan baru
                const optObjs = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
                const shuffledOpts = Utils.shuffleArray(optObjs);
                key = shuffledOpts.findIndex(o => o.isCorrect);
                out.options = shuffledOpts.map(o => o.text);
            } else if (type === 'pgk') {
                key = [...q.correctSet].sort((a, b) => a - b);
            } else if (type === 'bs') {
                key = [...q.correctBools];
            } else if (type === 'mj') {
                key = [...q.correctPairs];
            }
            // Salin semua field kecuali kunci jawaban & pembahasan (kunci hanya di _v; pembahasan
            // tidak ada di sesi aktif seperti sebelumnya agar tidak membocorkan jawaban)
            const { correctIndex, correctSet, correctBools, correctPairs, options, explanation, ...rest } = q;
            // Obfuscate kunci jawaban pada sesi pengerjaan aktif di browser agar tidak terbaca via inspect DevTools
            const tokenStr = `${q.id}:${JSON.stringify(key)}:0`;
            const token = (typeof btoa !== 'undefined') ? btoa(tokenStr) : Buffer.from(tokenStr).toString('base64');
            return { ...rest, ...out, type, _v: token };
        });
    },

    _startTimer() {
        clearInterval(State.activeSession.timerInterval);

        // Sinkronisasi waktu presisi berbasis selisih jam dinding nyata (wall-clock timestamp delta)
        // Mencegah perlambatan/kecurangan timer saat layar ponsel mati atau tab throttling aktif
        const syncTime = () => {
            if (!State.activeSession || !State.activeSession.startTimeMs) return;
            const elapsedSec = Math.floor((Date.now() - State.activeSession.startTimeMs) / 1000);
            State.activeSession.remainingSeconds = Math.max(0, CONFIG.EXAM_DURATION_SECONDS - elapsedSec);
            this._updateTimerDisplay(State.activeSession.remainingSeconds);
            this._ensureLockdownGuard();

            if (State.activeSession.remainingSeconds <= 0) {
                clearInterval(State.activeSession.timerInterval);
                Utils.showToast("Alokasi waktu ujian telah habis! Mengumpulkan jawaban otomatis.");
                this.finalizeSubmit();
            }
        };

        syncTime();
        State.activeSession.timerInterval = setInterval(syncTime, 1000);
    },

    saveActiveSession() {
        if (!State.activeSession || !State.activeSession.startTimeMs || State.activeSession.startTimeMs === 0) return;
        try {
            const payload = {
                name: State.activeSession.name,
                className: State.activeSession.className,
                absen: State.activeSession.absen,
                ip: State.activeSession.ip,
                startTimeMs: State.activeSession.startTimeMs,
                questions: State.activeSession.questions,
                currentIndex: State.activeSession.currentIndex,
                selectedAnswers: State.activeSession.selectedAnswers,
                doubtFlags: State.activeSession.doubtFlags,
                tabSwitches: State.activeSession.tabSwitches,
                lockdown: State.activeSession.lockdown
            };
            localStorage.setItem(CONFIG.STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(payload));
        } catch (e) {
            console.error("Gagal auto-save sesi aktif:", e);
        }
    },

    clearActiveSession() {
        try {
            localStorage.removeItem(CONFIG.STORAGE_KEYS.ACTIVE_SESSION);
        } catch (e) {}
    },

    restoreActiveSession() {
        try {
            const raw = localStorage.getItem(CONFIG.STORAGE_KEYS.ACTIVE_SESSION);
            if (!raw) return false;
            const session = JSON.parse(raw);
            if (!session || !session.startTimeMs || !session.questions || session.questions.length === 0) {
                this.clearActiveSession();
                return false;
            }

            // Jika identitas ini sudah tercatat pernah mengumpulkan ujian, batalkan pemulihan
            const lockedRecord = State.findRecordByIdentity(session.name, session.className, session.absen);
            if (lockedRecord) {
                this.clearActiveSession();
                return false;
            }

            // Hitung sisa waktu presisi jam dinding (wall-clock delta)
            const elapsedSec = Math.floor((Date.now() - session.startTimeMs) / 1000);
            const remainingSec = CONFIG.EXAM_DURATION_SECONDS - elapsedSec;

            const lockdown = (CONFIG.ANTI_CHEAT.REQUIRE_FULLSCREEN && this._fullscreenSupported())
                ? 'fullscreen' : 'tanpa-fullscreen';

            State.activeSession = {
                name: session.name || "Peserta",
                className: session.className || "XII A",
                absen: session.absen || 1,
                ip: session.ip || State.clientIpAddress,
                startTimeMs: session.startTimeMs,
                remainingSeconds: Math.max(0, remainingSec),
                timerInterval: null,
                questions: session.questions,
                currentIndex: session.currentIndex || 0,
                selectedAnswers: session.selectedAnswers || {},
                doubtFlags: session.doubtFlags || {},
                tabSwitches: session.tabSwitches || 0,
                lockdown,
                autoSubmitReason: null
            };
            this._autoSubmitting = false;
            this._lastViolationAt = 0;
            this._isSubmitting = false;
            this._printScreenAt = 0;

            // Jika waktu telah habis saat perangkat mati atau peramban ditutup
            if (remainingSec <= 0) {
                Utils.showToast("Waktu ujian telah habis saat sesi tidak aktif. Mengumpulkan jawaban otomatis...", false);
                this.finalizeSubmit();
                return true;
            }

            // Pulihkan tampilan ke ruang pengerjaan ujian
            document.getElementById('screen-lobby').classList.add('hidden');
            document.getElementById('screen-review').classList.add('hidden');
            document.getElementById('screen-active-exam').classList.remove('hidden');

            document.getElementById('exam-hud-name').textContent = State.activeSession.name;
            document.getElementById('exam-hud-class').textContent = `${State.activeSession.className} • #${String(State.activeSession.absen).padStart(2, '0')}`;
            document.getElementById('exam-hud-ip').textContent = `Sesi Dipulihkan Otomatis`;

            const cheatPill = document.getElementById('exam-hud-cheat-pill');
            const cheatCount = document.getElementById('exam-hud-cheat-count');
            if (cheatPill && cheatCount) {
                cheatPill.classList.remove('hidden');
                const st = this._getAntiCheatStatus(State.activeSession.tabSwitches || 0);
                cheatCount.textContent = st.statusLabel;
                cheatCount.className = st.badgeClass;
            }

            this._updateWatermark();
            this._setQuestionBlur(false);
            this._startTimer();
            this.renderQuestion(State.activeSession.currentIndex);
            this.renderPalette();
            this._updateAnsweredCount();

            // Layar penuh diminta ulang (butuh klik siswa) sebelum soal terlihat
            if (State.activeSession.lockdown === 'fullscreen') this._showFullscreenGuard();

            Utils.showToast("Sesi ujian Anda berhasil dipulihkan secara otomatis. Melanjutkan pengerjaan...", true);
            // Refresh/muat ulang halaman saat ujian dihitung sebagai 1 pelanggaran
            this._recordViolation();
            return true;
        } catch (e) {
            console.error("Gagal memulihkan sesi aktif:", e);
            this.clearActiveSession();
            return false;
        }
    },

    _updateTimerDisplay(seconds) {
        const timerEl = document.getElementById('exam-global-timer');
        if (!timerEl) return;
        timerEl.textContent = Utils.formatTime(seconds);

        if (seconds <= 300) {
            timerEl.className = "font-mono text-lg font-bold text-rose-600 animate-pulse";
        } else if (seconds <= 900) {
            timerEl.className = "font-mono text-lg font-bold text-amber-600";
        } else {
            timerEl.className = "font-mono text-lg font-bold text-slate-900";
        }
    },

    _updateAnsweredCount() {
        if (!State.activeSession || !State.activeSession.questions) return;
        const total = CONFIG.TOTAL_QUESTIONS;
        const answeredCount = this._countAnswered();
        const doubtCount = Object.keys(State.activeSession.doubtFlags || {}).filter(k => State.activeSession.doubtFlags[k]).length;
        const unansweredCount = Math.max(0, total - answeredCount);

        const hudEl = document.getElementById('exam-hud-answered');
        if (hudEl) hudEl.textContent = `${answeredCount} / ${total}`;

        const progressBar = document.getElementById('exam-progress-bar');
        if (progressBar && progressBar.style) {
            const pct = Math.round((answeredCount / total) * 100);
            progressBar.style.width = `${pct}%`;
        }

        const palAns = document.getElementById('pal-stat-answered');
        const palDoubt = document.getElementById('pal-stat-doubt');
        const palUnans = document.getElementById('pal-stat-unanswered');
        if (palAns) palAns.textContent = answeredCount;
        if (palDoubt) palDoubt.textContent = doubtCount;
        if (palUnans) palUnans.textContent = unansweredCount;
    },

    _getAntiCheatStatus(sw) {
        const count = Number(sw) || 0;
        if (count === 0) {
            return {
                badgeClass: "text-emerald-700 font-bold tabular-nums",
                statusLabel: "0x • JUJUR",
                warningText: ""
            };
        } else if (count === 1) {
            return {
                badgeClass: "text-blue-600 font-bold tabular-nums",
                statusLabel: "1x Tab • KECURANGAN RINGAN",
                warningText: "⚠️ Peringatan Integritas: Terdeteksi 1x KECURANGAN RINGAN (meninggalkan jendela ujian). Harap jaga fokus pengerjaan tetap jujur."
            };
        } else if (count === 2) {
            return {
                badgeClass: "text-amber-600 font-bold tabular-nums",
                statusLabel: "2x Tab • TERINDIKASI KECURANGAN",
                warningText: "⚠️ Peringatan Pengawas: Terdeteksi 2x TERINDIKASI KECURANGAN (berpindah tab). Pengawas memantau deviasi pengerjaan Anda."
            };
        } else if (count >= 3 && count <= 4) {
            return {
                badgeClass: "text-orange-600 font-bold tabular-nums",
                statusLabel: `${count}x Tab • CURANG BERAT`,
                warningText: `🚨 Pelanggaran Integritas: Terdeteksi ${count}x CURANG BERAT! Pengerjaan Anda masuk pemantauan ketat pengawas!`
            };
        } else {
            return {
                badgeClass: "text-rose-600 font-bold tabular-nums animate-pulse",
                statusLabel: `${count}x Tab • CURANG EKSTREM`,
                warningText: `⛔ Pelanggaran Berat: Terdeteksi ${count}x CURANG EKSTREM! Integritas pengerjaan terputus dan terekam di berita acara pengawas.`
            };
        }
    },

    // Satu-satunya penghitung pelanggaran integritas. Semua jalur (pindah tab, layar penuh keluar,
    // salin/tempel, klik kanan, cetak, pintasan) lewat sini. Mencapai MAX_VIOLATIONS = kumpul otomatis.
    _recordViolation() {
        const s = State.activeSession;
        if (!s || !s.startTimeMs || this._isSubmitting || this._autoSubmitting) return;
        s.tabSwitches = (s.tabSwitches || 0) + 1;
        this._lastViolationAt = Date.now();
        this.saveActiveSession();

        const st = this._getAntiCheatStatus(s.tabSwitches);
        const cheatCount = document.getElementById('exam-hud-cheat-count');
        if (cheatCount) {
            cheatCount.textContent = st.statusLabel;
            cheatCount.className = st.badgeClass;
        }
        this._updateGuardCount();

        const { MAX_VIOLATIONS, WARN_AT } = CONFIG.ANTI_CHEAT;
        if (s.tabSwitches >= MAX_VIOLATIONS) {
            this._autoSubmit('batas-pelanggaran');
            return;
        }
        if (s.tabSwitches >= WARN_AT) {
            Utils.showToast(`Sisa ${MAX_VIOLATIONS - s.tabSwitches} pelanggaran sebelum jawaban dikumpulkan otomatis.`, false);
        } else if (st.warningText) {
            Utils.showToast(st.warningText, s.tabSwitches <= 1);
        }
    },

    // Satu kejadian yang memicu dua event (mis. pindah tab = visibilitychange + fullscreenchange)
    // hanya dihitung sekali dalam jendela 1,5 detik.
    _recordViolationOnce() {
        if (this._lastViolationAt && Date.now() - this._lastViolationAt < 1500) return;
        this._recordViolation();
    },

    _examActive() {
        const screen = document.getElementById('screen-active-exam');
        return !!(screen && !screen.classList.contains('hidden') &&
            State.activeSession && State.activeSession.startTimeMs > 0);
    },

    _bindAntiCheat() {
        // Pindah tab / minimize = samarkan soal + hitung 1 pelanggaran (visibilitychange saja yang menghitung)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this._setQuestionBlur(true);
                if (this._examActive()) this._recordViolationOnce();
            } else {
                this._setQuestionBlur(false);
            }
        });
        // Kehilangan fokus jendela (split-screen / app lain) = hanya samarkan soal, tidak dihitung
        window.addEventListener('blur', () => {
            if (this._examActive()) this._setQuestionBlur(true);
        });
        window.addEventListener('focus', () => this._setQuestionBlur(false));
    },

    // Proteksi salin/cetak/pintasan + watermark identitas + overlay fokus (port dari VectorArena)
    _bindQuestionProtection() {
        if (this._protectionBound) return;
        this._protectionBound = true;

        const style = document.createElement('style');
        style.id = 'exam-protection-style';
        style.textContent = [
            '#exam-question-panel { position: relative; overflow: hidden; }',
            '#exam-question-panel > .exam-watermark { position:absolute; inset:0; z-index:12; pointer-events:none; background-repeat:repeat; margin:0 !important; }',
            '#exam-question-panel #q-stem-text, #exam-question-panel #q-diagram-container, #exam-question-panel #q-options-container { user-select:none; -webkit-user-select:none; }',
            '#exam-question-panel.exam-focus-lost #q-stem-text,',
            '#exam-question-panel.exam-focus-lost #q-diagram-container,',
            '#exam-question-panel.exam-focus-lost #q-options-container,',
            '#exam-question-panel.exam-focus-lost #q-topic-badge,',
            '#exam-question-panel.exam-focus-lost #q-status-badge { filter: blur(7px); pointer-events:none; user-select:none; }',
            '#exam-focus-overlay { position:absolute; inset:0; z-index:30; display:none; align-items:center; justify-content:center; background:rgba(255,255,255,0.94); padding:24px; text-align:center; margin:0 !important; }',
            '#exam-question-panel.exam-focus-lost #exam-focus-overlay { display:flex; }'
        ].join('\n');
        document.head.appendChild(style);

        // Blokir salin / potong / klik-kanan / tempel saat ujian (pilih-teks & seret juga diblokir)
        ['copy', 'cut', 'paste'].forEach((evt) => {
            document.addEventListener(evt, (e) => {
                if (!this._examActive()) return;
                e.preventDefault();
                this._recordViolation();
            });
        });
        // Klik-kanan selalu diblokir; dari sentuhan (tekan-tahan) tidak dihitung sebagai pelanggaran
        document.addEventListener('contextmenu', (e) => {
            if (!this._examActive()) return;
            e.preventDefault();
            if (!this._isTouchInput(e)) this._recordViolation();
        });
        ['selectstart', 'dragstart'].forEach((evt) => {
            document.addEventListener(evt, (e) => {
                if (!this._examActive()) return;
                e.preventDefault();
            });
        });

        // Cetak lewat menu: samarkan + hitung (Ctrl+P diblokir di bawah sehingga tidak terhitung ganda)
        window.addEventListener('beforeprint', () => {
            if (!this._examActive()) return;
            this._setQuestionBlur(true);
            this._recordViolation();
        });
        window.addEventListener('afterprint', () => this._setQuestionBlur(false));

        // Pintasan papan klip / cetak / simpan / inspeksi. Tombol yang ditahan (e.repeat) = 1 pelanggaran
        document.addEventListener('keydown', (e) => {
            if (!this._examActive()) return;
            const k = (e.key || '').toLowerCase();
            if (e.key === 'PrintScreen') {
                this._printScreenAt = Date.now();
                e.preventDefault();
                if (!e.repeat) this._recordViolation();
                return;
            }
            const mod = e.ctrlKey || e.metaKey;
            const clipOrSave = mod && ['c', 'x', 'v', 'a', 'p', 's'].includes(k);
            const devTools = e.key === 'F12' || (mod && e.shiftKey && ['i', 'j', 'c'].includes(k)) || (mod && k === 'u');
            if (clipOrSave || devTools) {
                e.preventDefault();
                if (!e.repeat) this._recordViolation();
            }
        });
        // Sebagian OS hanya mengirim keyup untuk PrintScreen. Bila keydown sudah dihitung (<1 s), jangan hitung lagi
        document.addEventListener('keyup', (e) => {
            if (!this._examActive() || e.key !== 'PrintScreen') return;
            if (this._printScreenAt && Date.now() - this._printScreenAt < 1000) return;
            this._printScreenAt = Date.now();
            this._recordViolation();
        });

        // Wadah watermark + overlay fokus, ditambah di akhir panel agar tidak mengganggu tata letak
        const panel = document.getElementById('exam-question-panel');
        if (panel) {
            const wm = document.createElement('div');
            wm.className = 'exam-watermark';
            panel.appendChild(wm);

            const overlay = document.createElement('div');
            overlay.id = 'exam-focus-overlay';
            overlay.innerHTML = '<div><p class="text-sm font-bold text-slate-800">Layar tidak difokus</p><p class="mt-1 text-xs text-slate-500">Konten soal disamarkan. Setiap meninggalkan layar ujian dihitung sebagai pelanggaran integritas.</p></div>';
            panel.appendChild(overlay);
        }
    },

    // Samarkan / tampilkan kembali konten soal (blur + overlay fokus)
    _setQuestionBlur(blur) {
        const panel = document.getElementById('exam-question-panel');
        if (!panel) return;
        if (blur) panel.classList.add('exam-focus-lost');
        else panel.classList.remove('exam-focus-lost');
    },

    // Watermark identitas (nama + kelas + absen) di seluruh panel soal
    _updateWatermark() {
        const wm = document.querySelector('#exam-question-panel .exam-watermark');
        if (!wm) return;
        const s = State.activeSession || {};
        const name = String(s.name || '').trim();
        if (!name) { wm.style.backgroundImage = 'none'; return; }
        const className = String(s.className || '').trim().toUpperCase();
        const absen = parseInt(s.absen, 10) || 1;
        const line1 = Utils.escapeHtml(name);
        const line2 = Utils.escapeHtml(className + ' • #' + String(absen).padStart(2, '0'));
        const svg =
            "<svg xmlns='http://www.w3.org/2000/svg' width='380' height='210'>" +
            "<text x='50%' y='44%' font-size='16' font-family='Arial, sans-serif' font-weight='700' fill='rgba(79,70,229,0.15)' text-anchor='middle' transform='rotate(-30 190 100)'>" + line1 + "</text>" +
            "<text x='50%' y='62%' font-size='13' font-family='Arial, sans-serif' font-weight='700' fill='rgba(190,18,60,0.16)' text-anchor='middle' transform='rotate(-30 190 100)'>" + line2 + "</text>" +
            "</svg>";
        wm.style.backgroundImage = "url('data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) + "')";
    },

    // ---------------------------------------------------------------------
    // LAYAR PENUH (lockdown ala ExamView)
    // ---------------------------------------------------------------------
    _fullscreenSupported() {
        const el = document.documentElement;
        return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen));
    },

    _isFullscreen() {
        return !!(document.fullscreenElement || document.webkitFullscreenElement);
    },

    // Sentuhan / tekan-tahan (contextmenu dari layar sentuh) tidak dihitung sebagai pelanggaran
    _isTouchInput(e) {
        if (e && e.pointerType === 'touch') return true;
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
        const mq = window.matchMedia('(pointer: coarse)');
        return !!(mq && mq.matches);
    },

    // Mengembalikan Promise; ditolak bila browser menolak permintaan.
    // API berprefiks webkit yang tidak mengembalikan Promise: tunggu event fullscreenchange/error
    // (maks 1,5 s) dan sukses HANYA bila _isFullscreen() benar.
    _requestFullscreen() {
        const el = document.documentElement;
        return new Promise((resolve, reject) => {
            let settled = false;
            let timer = null;
            const changeEvents = ['fullscreenchange', 'webkitfullscreenchange'];
            const errorEvents = ['fullscreenerror', 'webkitfullscreenerror'];
            const finish = (ok, err) => {
                if (settled) return;
                settled = true;
                changeEvents.forEach((t) => document.removeEventListener(t, onChange));
                errorEvents.forEach((t) => document.removeEventListener(t, onError));
                if (timer) clearTimeout(timer);
                if (ok) resolve();
                else reject(err || new Error('Layar penuh ditolak'));
            };
            const onChange = () => { if (this._isFullscreen()) finish(true); };
            const onError = () => finish(false);

            changeEvents.forEach((t) => document.addEventListener(t, onChange));
            errorEvents.forEach((t) => document.addEventListener(t, onError));
            timer = setTimeout(() => finish(false, new Error('Layar penuh tidak merespons')), 1500);
            try {
                const fn = el.requestFullscreen || el.webkitRequestFullscreen;
                const ret = fn.call(el);
                if (ret && typeof ret.then === 'function') {
                    ret.then(() => finish(true), (err) => finish(false, err));
                }
            } catch (err) {
                finish(false, err);
            }
        });
    },

    _exitFullscreen() {
        try {
            const fn = document.exitFullscreen || document.webkitExitFullscreen;
            if (fn) {
                const ret = fn.call(document);
                if (ret && typeof ret.catch === 'function') ret.catch(() => {});
            }
        } catch (err) {}
    },

    _bindFullscreenGuard() {
        const onChange = () => this._onFullscreenChange();
        document.addEventListener('fullscreenchange', onChange);
        document.addEventListener('webkitfullscreenchange', onChange);
        this._createFullscreenGuard();
    },

    // Overlay pemblokir: menutupi seluruh layar sampai siswa kembali ke layar penuh.
    // Dibuat ulang bila terhapus dari DOM (lihat _ensureLockdownGuard)
    _createFullscreenGuard() {
        if (document.getElementById('exam-fullscreen-guard')) return;
        const guard = document.createElement('div');
        guard.id = 'exam-fullscreen-guard';
        guard.style.cssText = 'position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,0.96);padding:24px;';
        guard.innerHTML =
            '<div style="max-width:28rem;width:100%;background:#fff;border-radius:12px;padding:24px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,0.4);">' +
                '<p style="font-size:16px;font-weight:700;color:#0f172a;">Ujian Ditahan: Layar Penuh Terputus</p>' +
                '<p style="margin-top:8px;font-size:13px;line-height:1.6;color:#475569;">Anda keluar dari layar penuh. Kembali ke layar penuh untuk melanjutkan. Setiap keluar dari layar penuh dihitung sebagai pelanggaran.</p>' +
                '<p id="exam-fullscreen-guard-count" style="margin-top:12px;font-family:monospace;font-size:12px;font-weight:700;color:#be123c;"></p>' +
                '<button type="button" id="exam-fullscreen-guard-btn" style="margin-top:16px;width:100%;padding:12px;border-radius:8px;background:#1e40af;color:#fff;font-weight:700;font-size:14px;">Kembali ke Layar Penuh</button>' +
                '<p id="exam-fullscreen-guard-msg" style="display:none;margin-top:10px;font-size:12px;color:#be123c;"></p>' +
            '</div>';
        document.body.appendChild(guard);
        const btn = document.getElementById('exam-fullscreen-guard-btn');
        if (btn) btn.addEventListener('click', () => this._resumeFullscreen());
    },

    // Dipanggil tiap detik: bila harus layar penuh tetapi tidak sedang layar penuh, pastikan overlay ada.
    // Tidak menambah pelanggaran (pelanggaran hanya dari event fullscreenchange)
    _ensureLockdownGuard() {
        if (!this._examActive() || this._isSubmitting || State.activeSession.lockdown !== 'fullscreen') return;
        if (this._isFullscreen()) {
            this._hideFullscreenGuard();
            return;
        }
        this._showFullscreenGuard();
    },

    _onFullscreenChange() {
        if (!this._examActive() || State.activeSession.lockdown !== 'fullscreen') return;
        if (this._isFullscreen()) {
            this._hideFullscreenGuard();
            return;
        }
        this._showFullscreenGuard();
        this._recordViolationOnce();
    },

    _showFullscreenGuard() {
        this._createFullscreenGuard();
        const guard = document.getElementById('exam-fullscreen-guard');
        if (!guard) return;
        guard.style.display = 'flex';
        this._updateGuardCount();
    },

    _hideFullscreenGuard() {
        const guard = document.getElementById('exam-fullscreen-guard');
        if (guard) guard.style.display = 'none';
    },

    _updateGuardCount() {
        const el = document.getElementById('exam-fullscreen-guard-count');
        if (!el || !State.activeSession) return;
        el.textContent = `Pelanggaran: ${State.activeSession.tabSwitches || 0} / ${CONFIG.ANTI_CHEAT.MAX_VIOLATIONS}`;
    },

    async _resumeFullscreen() {
        const msg = document.getElementById('exam-fullscreen-guard-msg');
        try {
            await this._requestFullscreen();
            this._hideFullscreenGuard();
            if (msg) msg.style.display = 'none';
        } catch (err) {
            if (msg) {
                msg.textContent = 'Browser menolak layar penuh. Tekan tombol sekali lagi.';
                msg.style.display = 'block';
            }
        }
    }
};

if (typeof module !== 'undefined') {
    module.exports = { ExamModule };
}
