// ==========================================================================
// AAS FISIKA XII SMAN 78 - FUNGSI UTILITAS & PENDUKUNG (FORMAT, TOAST, ESCAPE)
// ==========================================================================

const Utils = {
    escapeHtml(str) {
        if (!str) return "";
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    },

    formatNumber(num) {
        return Number(num || 0).toLocaleString('id-ID');
    },

    formatTime(seconds) {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    },

    shuffleArray(arr) {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    },

    // Nilai 0–100 dengan 1 desimal, format Indonesia (mis. 76,7)
    formatGrade(num) {
        return Number(num || 0).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    },

    // Komponen tanggal & menit WIB (Asia/Jakarta) untuk `now`: { dateStr 'YYYY-MM-DD', day 0–6 (0=Min), totalMins }
    _jakartaParts(now) {
        const parts = new Intl.DateTimeFormat("en-US", {
            timeZone: "Asia/Jakarta",
            weekday: "short",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "numeric",
            minute: "numeric",
            hour12: false
        }).formatToParts(now);
        const p = {};
        parts.forEach(part => p[part.type] = part.value);
        const dayMap = { "Sun": 0, "Mon": 1, "Tue": 2, "Wed": 3, "Thu": 4, "Fri": 5, "Sat": 6 };
        let hour = parseInt(p.hour, 10);
        if (hour === 24) hour = 0;
        return {
            dateStr: `${p.year}-${p.month}-${p.day}`,
            day: dayMap[p.weekday],
            totalMins: hour * 60 + parseInt(p.minute, 10)
        };
    },

    // Tanggal ujian dari CONFIG.EXAM_DATE ('YYYY-MM-DD' atau '' = belum ditetapkan)
    _examDate() {
        const v = String((CONFIG && CONFIG.EXAM_DATE) || '').trim();
        return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
    },

    // Jadwal ujian: hanya hari Rabu 06:30 s.d. 16:00 WIB (Asia/Jakarta).
    // Bila EXAM_DATE diisi, hanya pada tanggal tersebut. Parameter `now` opsional (untuk uji).
    isWithinExamSchedule(now = new Date()) {
        try {
            const t = this._jakartaParts(now);
            if (t.day !== 3) return false;                        // Rabu saja
            if (t.totalMins < 390 || t.totalMins >= 960) return false; // 06:30 (390) s.d. < 16:00 (960)
            const examDate = this._examDate();
            return !examDate || t.dateStr === examDate;
        } catch (e) {
            return false;
        }
    },

    // Pembahasan & kunci: TERKUNCI bila EXAM_DATE kosong (hanya dibuka manual guru).
    // Bila EXAM_DATE diisi: terbuka mulai EXAM_DATE pukul 16:00 WIB dan seterusnya.
    isReviewWindow(now = new Date()) {
        try {
            const examDate = this._examDate();
            if (!examDate) return false;
            const t = this._jakartaParts(now);
            if (t.dateStr > examDate) return true;
            if (t.dateStr < examDate) return false;
            return t.totalMins >= 960; // Tanggal ujian: mulai 16:00
        } catch (e) {
            return false;
        }
    },

    showToast(msg, isSuccess = true) {
        const toast = document.getElementById('edu-toast');
        const text = document.getElementById('edu-toast-text');
        const dot = document.getElementById('edu-toast-dot');
        if (!toast || !text) return;

        text.textContent = msg;
        if (dot) {
            dot.className = isSuccess 
                ? "w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" 
                : "w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0";
        }

        toast.classList.remove('hidden');
        toast.classList.add('flex');
        clearTimeout(this._toastTimeout);
        this._toastTimeout = setTimeout(() => {
            toast.classList.add('hidden');
            toast.classList.remove('flex');
        }, 3600);
    },

    async detectIp() {
        const endpoints = [
            'https://api.ipify.org?format=json',
            'https://api64.ipify.org?format=json',
            'https://ipapi.co/json/'
        ];

        let detected = "";
        for (const url of endpoints) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 3500);
                const res = await fetch(url, { signal: controller.signal });
                clearTimeout(timeout);
                if (res.ok) {
                    const data = await res.json();
                    if (data.ip) {
                        detected = String(data.ip).trim();
                        break;
                    }
                }
            } catch (e) {}
        }

        if (!detected) {
            let saved = localStorage.getItem(CONFIG.STORAGE_KEYS.FALLBACK_IP);
            if (!saved) {
                const s1 = 103, s2 = 119;
                const s3 = Math.floor(20 + Math.random() * 200);
                const s4 = Math.floor(10 + Math.random() * 230);
                saved = `${s1}.${s2}.${s3}.${s4}`;
                localStorage.setItem(CONFIG.STORAGE_KEYS.FALLBACK_IP, saved);
            }
            detected = saved;
        }

        State.clientIpAddress = detected;
        const displayEl = document.getElementById('header-ip-display');
        if (displayEl) displayEl.textContent = detected;
        return detected;
    }
};

if (typeof module !== 'undefined') {
    module.exports = { Utils };
}
