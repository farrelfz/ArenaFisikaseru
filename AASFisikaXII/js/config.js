// ==========================================================================
// AAS FISIKA XII SMAN 78 - KONFIGURASI GLOBAL SISTEM EVALUASI FISIKA
// ==========================================================================

const CONFIG = {
    VERSION: '1.1.0',

    // Google Spreadsheet Integration
    SPREADSHEET_ID: '', // Isi ID Google Spreadsheet setelah deploy (kosong = sinkronisasi spreadsheet nonaktif)
    get SPREADSHEET_EDIT_URL() {
        return this.SPREADSHEET_ID ? `https://docs.google.com/spreadsheets/d/${this.SPREADSHEET_ID}/edit?usp=sharing` : '';
    },
    get SPREADSHEET_GVIZ_URL() {
        return this.SPREADSHEET_ID ? `https://docs.google.com/spreadsheets/d/${this.SPREADSHEET_ID}/gviz/tq?tqx=out:json` : '';
    },
    get SPREADSHEET_CSV_URL() {
        return this.SPREADSHEET_ID ? `https://docs.google.com/spreadsheets/d/${this.SPREADSHEET_ID}/export?format=csv` : '';
    },

    // URL Webhook Google Apps Script Default (Otomatis dipakai di semua gawai siswa)
    DEFAULT_WEBHOOK_URL: '', // URL Web App Apps Script (diisi guru setelah deploy; kosong = tanpa webhook)

    // Standar Evaluasi Akademik
    EXAM_DURATION_SECONDS: 5400, // 1 Jam 30 Menit (90 Menit)
    TOTAL_QUESTIONS: 30,
    ACADEMIC_KKM: 75.0,
    CLASSES: ['XII A', 'XII B', 'XII C'],

    // Jadwal Pelaksanaan Ujian Resmi (WIB / Asia/Jakarta)
    // Terbuka otomatis hanya hari Rabu jam 06:30 WIB s.d. 16:00 WIB
    SCHEDULE: {
        ENABLED: true,
        OPEN_DAY_NAME: 'Rabu',
        OPEN_HOUR_TEXT: '06:30 WIB',
        CLOSE_DAY_NAME: 'Rabu',
        CLOSE_HOUR_TEXT: '16:00 WIB',
        LABEL: 'Rabu 06:30–16:00 WIB'
    },
    // Tanggal pelaksanaan PAS (YYYY-MM-DD, Rabu, WIB). Kosong = ujian buka setiap Rabu 06:30–16:00
    // dan pembahasan TERKUNCI sampai guru membukanya manual. Diisi = ujian hanya pada tanggal itu,
    // pembahasan terbuka otomatis mulai tanggal itu pukul 16:00 WIB dan seterusnya.
    // Harus sama dengan Code.gs (`const EXAM_DATE`, atau Script Property EXAM_DATE).
    EXAM_DATE: '',
    // Status server dianggap segar selama 10 menit (tidak dipersist sebagai override)
    SERVER_STATUS_TTL_MS: 600000,

    // Helper Dinamis (Menghindari Hardcode Angka di Template UI)
    get DURATION_MINUTES() {
        return Math.floor(this.EXAM_DURATION_SECONDS / 60);
    },
    get DURATION_TEXT() {
        const hrs = Math.floor(this.EXAM_DURATION_SECONDS / 3600);
        const mins = Math.floor((this.EXAM_DURATION_SECONDS % 3600) / 60);
        return `${this.DURATION_MINUTES} Menit (${hrs} Jam${mins > 0 ? ' ' + mins + ' Menit' : ''})`;
    },
    // Skor murni: nilai akademik = benar ÷ 30 × 100 (tanpa bonus kecepatan)
    get MAX_TOTAL_SCORE() {
        return 100;
    },
    get MIN_CORRECT_FOR_KKM() {
        return Math.ceil((this.ACADEMIC_KKM / 100) * this.TOTAL_QUESTIONS);
    },

    // Storage Keys (LocalStorage & SessionStorage)
    STORAGE_KEYS: {
        RECORDS: 'aasfisika12_78_records_v1',
        IP_MAP: 'aasfisika12_78_ip_locks_v1',
        WEBHOOK: 'aasfisika12_78_webhook_url_v1',
        TEACHER_PIN: 'aasfisika12_78_teacher_pin_v1',
        EXAM_CONFIG: 'aasfisika12_78_exam_config_v1',
        TEACHER_SESSION: 'aasfisika12_78_teacher_session_v1',
        FALLBACK_IP: 'aasfisika12_78_device_ip_v1',
        ACTIVE_SESSION: 'aasfisika12_78_active_exam_session_v1',
        PENDING_SYNC: 'aasfisika12_78_pending_sync_v1',
        ADMIN_TOKEN: 'aasfisika12_78_admin_token_session_v1'
    },

    // Parameter Ketahanan Pengiriman ke Google Spreadsheet
    SYNC_RETRY: {
        MAX_ATTEMPTS: 5,          // Maksimal percobaan per pengiriman
        BASE_DELAY_MS: 1200,      // Jeda awal antar percobaan (backoff eksponensial)
        REQUEST_TIMEOUT_MS: 20000 // Batas waktu satu permintaan fetch
    },

    // Mode Lockdown Ujian (ala ExamView): layar penuh wajib + batas pelanggaran
    ANTI_CHEAT: {
        REQUIRE_FULLSCREEN: true, // Mulai ujian meminta layar penuh; keluar layar penuh = pelanggaran
        MAX_VIOLATIONS: 5,        // Mencapai batas ini = jawaban dikumpulkan otomatis
        WARN_AT: 3                // Mulai pelanggaran ke-N tampilkan peringatan sisa kesempatan
    },

    // Default Passcode Guru Administrator
    DEFAULT_TEACHER_PIN: 'GURU78'
};

if (typeof module !== 'undefined') {
    module.exports = { CONFIG };
}
