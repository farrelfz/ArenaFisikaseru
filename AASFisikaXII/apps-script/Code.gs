// ==========================================================================
// KODE GOOGLE APPS SCRIPT AAS FISIKA XII SMAN 78 (EDISI 30 BUTIR SOAL PAS)
// FITUR UTAMA:
// 1. Sheet Khusus "Pertanyaan & Kunci Jawaban" (30 soal PAS Fisika XII: PG, PGK, B-S, MJ)
// 2. Sheet Kelas Terpisah (1 Kelas 1 Sheet: "XII A", "XII B", "XII C")
// 3. Kolom "Nilai Quiz" (0-100) & Urutan Tabel Rapi Mudah Dibaca
// 4. Highlight Warna Visual (Hijau Pastel = Tuntas, Merah Muda = Remedial)
// 5. Anti-Timpa berbasis IDENTITAS (Nama + Kelas + Absen, ternormalisasi). IP bukan kunci.
//    Nilai DIHITUNG ULANG di server (benar/30 x 100); kiriman di luar jadwal ditolak.
// 6. LockService Mutex (Perlindungan Tombol Klik Ganda / Double-Click)
// 7. Container-bound: script ini dipasang di dalam spreadsheet tujuan.
//    Isi SPREADSHEET_ID hanya bila ingin membuka spreadsheet tertentu.
// 8. Aksi guru (setExamConfig, clearAllData) wajib ADMIN_TOKEN (Script Property).
// ==========================================================================

// Kosongkan ("") bila script terikat (bound) ke spreadsheet tujuan.
// Isi dengan ID spreadsheet bila diperlukan (lihat apps-script/README.md).
const SPREADSHEET_ID = "";

const TOTAL_QUESTIONS = 30; // Jumlah butir soal PAS
const KKM = 75;             // Kriteria Ketuntasan Minimal
const DEFAULT_CLASS = "XII A";
const CLASSES = ["XII A", "XII B", "XII C"]; // Kelas resmi: ditolak bila di luar daftar ini
const QUESTION_SHEET_NAME = "Pertanyaan & Kunci Jawaban";
// Tanggal pelaksanaan PAS (YYYY-MM-DD, Rabu, WIB). Kosong = belum ditetapkan: ujian buka setiap Rabu
// 06:30–16:00 WIB dan pembahasan TERKUNCI sampai guru membukanya manual. Diisi = ujian hanya pada
// tanggal itu dan pembahasan terbuka mulai tanggal itu pukul 16:00 WIB. Script Property EXAM_DATE menimpa nilai ini.
const EXAM_DATE = "";
const QUEUE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // Kiriman tertunda maksimal 7 hari setelah antre

// Akses spreadsheet: openById bila SPREADSHEET_ID diisi, selain itu spreadsheet aktif (bound)
function getSpreadsheet_() {
  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

// Menu kustom di Google Spreadsheet saat file dibuka oleh guru
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("AAS Fisika XII SMAN 78")
    .addItem("⏰ Jadwal Otomatis (Rabu 06:30 s.d. 16:00 WIB)", "manualAutoSchedule")
    .addSeparator()
    .addItem("🟢 Paksa Buka Pendaftaran (Manual Override)", "manualOpenExam")
    .addItem("🔴 Paksa Tutup Pendaftaran (Manual Override)", "manualCloseExam")
    .addSeparator()
    .addItem("🔓 Buka Kunci Pembahasan Siswa (Manual)", "manualOpenReview")
    .addItem("🔒 Kunci Pembahasan Siswa (Manual)", "manualLockReview")
    .addItem("⏰ Pembahasan Otomatis (Mulai Hari Pelaksanaan 16:00 WIB)", "manualAutoReview")
    .addSeparator()
    .addItem("🔑 Atur Token Admin", "manualSetAdminToken")
    .addItem("Buat / Reset Sheet Bank Soal & Kunci (30 Soal)", "manualInitQuestionBank")
    .addToUi();
}

function manualAutoSchedule() {
  PropertiesService.getScriptProperties().setProperty("EXAM_OVERRIDE", "auto");
  SpreadsheetApp.getUi().alert("STATUS: Ujian diatur mengikuti JADWAL OTOMATIS (Rabu 06:30 WIB s.d. 16:00 WIB)!");
}

function manualOpenExam() {
  PropertiesService.getScriptProperties().setProperty("EXAM_OVERRIDE", "manual_open");
  SpreadsheetApp.getUi().alert("STATUS: Pendaftaran Ujian DIBUKA MANUAL (Override) untuk seluruh siswa!");
}

function manualCloseExam() {
  PropertiesService.getScriptProperties().setProperty("EXAM_OVERRIDE", "manual_closed");
  SpreadsheetApp.getUi().alert("STATUS: Pendaftaran Ujian DITUTUP MANUAL (Override). Akses pengerjaan dikunci.");
}

function manualOpenReview() {
  PropertiesService.getScriptProperties().setProperty("REVIEW_OVERRIDE", "manual_allowed");
  SpreadsheetApp.getUi().alert("STATUS: Kunci jawaban & pembahasan DIBUKA MANUAL untuk siswa.");
}

function manualLockReview() {
  PropertiesService.getScriptProperties().setProperty("REVIEW_OVERRIDE", "manual_locked");
  SpreadsheetApp.getUi().alert("STATUS: Kunci jawaban & pembahasan DIKUNCI MANUAL. Siswa tidak dapat melihat kunci jawaban.");
}

function manualAutoReview() {
  PropertiesService.getScriptProperties().setProperty("REVIEW_OVERRIDE", "auto");
  SpreadsheetApp.getUi().alert("STATUS: Kunci jawaban mengikuti JADWAL OTOMATIS: terbuka pukul 16:00 WIB pada hari pelaksanaan (EXAM_DATE). Jika EXAM_DATE belum diisi, pembahasan tetap terkunci sampai dibuka manual.");
}

// Menyetel token admin server (Script Property ADMIN_TOKEN). Wajib untuk setExamConfig & clearAllData.
function manualSetAdminToken() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt("Atur Token Admin", "Masukkan token admin (minimal 8 karakter). Token yang sama wajib diisi di panel guru (tab Integrasi & Sandi).", ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  const token = String(res.getResponseText() || "").trim();
  if (token.length < 8) {
    ui.alert("Token ditolak: minimal 8 karakter. Token lama tidak diubah.");
    return;
  }
  PropertiesService.getScriptProperties().setProperty("ADMIN_TOKEN", token);
  ui.alert("Token admin tersimpan. Isi token yang sama di panel guru (tab Integrasi & Sandi).");
}

function manualInitQuestionBank() {
  const ss = getSpreadsheet_();
  ensureQuestionBankSheet(ss);
  SpreadsheetApp.getUi().alert("Sheet \"" + QUESTION_SHEET_NAME + "\" (" + TOTAL_QUESTIONS + " Soal) berhasil dibuat dan diisi lengkap!");
}

// Tanggal ujian efektif: Script Property EXAM_DATE (bila diisi) menimpa konstanta EXAM_DATE. '' = belum ditetapkan.
function examDate_() {
  const prop = String(PropertiesService.getScriptProperties().getProperty("EXAM_DATE") || "").trim();
  const v = prop || String(EXAM_DATE || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
}

// Jadwal Ujian Resmi: hanya hari Rabu 06:30 WIB s.d. 16:00 WIB; bila EXAM_DATE diisi, hanya pada tanggal itu.
// Parameter `now` opsional (default: waktu sekarang).
function isWithinExamSchedule(now) {
  const t = now || new Date();
  const parts = Utilities.formatDate(t, "Asia/Jakarta", "u,HH,mm").split(",");
  const day = parseInt(parts[0], 10); // 1 = Sen, 2 = Sel, 3 = Rab, 4 = Kam, 5 = Jum, 6 = Sab, 7 = Min
  const totalMins = parseInt(parts[1], 10) * 60 + parseInt(parts[2], 10);

  // Rabu saja: >= 06:30 (390m) dan < 16:00 (960m)
  if (day !== 3 || totalMins < 390 || totalMins >= 960) return false;
  const examDate = examDate_();
  return !examDate || Utilities.formatDate(t, "Asia/Jakarta", "yyyy-MM-dd") === examDate;
}

// Status buka ujian SATU-SUMBER untuk doGet & doPost. Override guru (EXAM_OVERRIDE) menang atas jadwal:
// manual_open = buka (apa pun harinya), manual_closed = tutup, auto = jadwal Rabu 06:30–16:00 WIB.
function isExamOpenNow_(now) {
  const mode = PropertiesService.getScriptProperties().getProperty("EXAM_OVERRIDE") || "auto";
  if (mode === "manual_open") return true;
  if (mode === "manual_closed") return false;
  return isWithinExamSchedule(now);
}

// Pembahasan & kunci jawaban: TERKUNCI bila EXAM_DATE kosong (hanya dibuka manual guru).
// Bila EXAM_DATE diisi: terbuka mulai tanggal itu pukul 16:00 WIB dan seterusnya. Parameter `now` opsional (untuk uji).
function isReviewWindow(now) {
  const examDate = examDate_();
  if (!examDate) return false;
  const t = now || new Date();
  const dateStr = Utilities.formatDate(t, "Asia/Jakarta", "yyyy-MM-dd");
  if (dateStr > examDate) return true;
  if (dateStr < examDate) return false;
  const parts = Utilities.formatDate(t, "Asia/Jakarta", "u,HH,mm").split(",");
  return parseInt(parts[1], 10) * 60 + parseInt(parts[2], 10) >= 960; // Tanggal ujian: mulai 16:00
}

// Kunci identitas siswa = nama + kelas + absen, ternormalisasi (trim, lowercase, spasi ganda -> satu).
// HARUS SAMA dengan State.identityKeyFor di js/state.js.
function identityKey_(name, className, absen) {
  return [
    String(name || "").trim().replace(/\s+/g, " ").toLowerCase(),
    String(className || "").trim().toUpperCase(),
    String(parseInt(absen, 10) || 0)
  ].join("|||");
}

// Netralkan sel teks yang diawali = + - @ agar tidak dieksekusi sebagai rumus
function neutralizeCell_(value) {
  const s = String(value === undefined || value === null ? "" : value);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

// Kiriman tertunda: queuedAt (ISO) harus jatuh dalam jendela jadwal ujian dan tidak lebih dari 7 hari lalu
function isQueuedWithinWindow_(d, nowMs) {
  if (!d.queuedAt) return false;
  const qMs = Date.parse(String(d.queuedAt));
  if (isNaN(qMs) || qMs > nowMs || nowMs - qMs > QUEUE_MAX_AGE_MS) return false;
  return isWithinExamSchedule(new Date(qMs));
}

// Perbandingan string waktu-konstan (tanpa berhenti di karakter pertama yang beda) untuk token admin
function constantTimeEquals_(a, b) {
  const x = String(a);
  const y = String(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) {
    diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  }
  return diff === 0;
}

// Token admin: Script Property ADMIN_TOKEN wajib diset. Mengembalikan pesan error, atau '' bila valid.
function adminAuthError_(provided) {
  const expected = String(PropertiesService.getScriptProperties().getProperty("ADMIN_TOKEN") || "");
  if (!expected) {
    return "Token admin server belum diatur. Buka menu 'AAS Fisika XII SMAN 78 > 🔑 Atur Token Admin' di Spreadsheet, lalu isi token yang sama di panel guru (tab Integrasi & Sandi).";
  }
  if (!constantTimeEquals_(provided === undefined || provided === null ? "" : provided, expected)) {
    return "Token admin tidak valid.";
  }
  return "";
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ==========================================================================
// FUNGSI UTAMA: MENERIMA DATA HASIL UJIAN DARI WEB AASFISIKAXII
// ==========================================================================
function doPost(e) {
  // 1. Kunci eksekusi untuk mencegah klik ganda (double-click/spamming)
  const lock = LockService.getScriptLock();
  const hasLock = lock.tryLock(20000); // Tunggu antrean maksimal 20 detik

  if (!hasLock) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: "Server sedang sibuk memproses antrean data. Silakan coba kembali."
    })).setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const ss = getSpreadsheet_();

    // Pastikan sheet Bank Soal & Kunci Jawaban selalu tersedia
    ensureQuestionBankSheet(ss);

    // Parse payload data kiriman ujian
    let d = {};
    if (e && e.postData && e.postData.contents) {
      d = JSON.parse(e.postData.contents);
    } else {
      return ContentService.createTextOutput(JSON.stringify({
        status: "error",
        message: "Tidak ada data payload yang diterima."
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // Aksi Pengaturan Sesi Ujian dari Guru (Buka/Tutup Ujian, Kunci Pembahasan) — wajib token admin
    if (d.action === "setExamConfig") {
      const authErr = adminAuthError_(d.adminToken);
      if (authErr) return jsonOut_({ status: "error", message: authErr });
      const props = PropertiesService.getScriptProperties();
      if (d.override !== undefined) {
        props.setProperty("EXAM_OVERRIDE", String(d.override));
      }
      if (typeof d.isOpen === "boolean") {
        props.setProperty("EXAM_OVERRIDE", d.isOpen ? "manual_open" : "manual_closed");
      }
      if (d.overrideReview !== undefined) {
        props.setProperty("REVIEW_OVERRIDE", String(d.overrideReview));
      }
      if (typeof d.allowReview === "boolean") {
        props.setProperty("REVIEW_OVERRIDE", d.allowReview ? "manual_allowed" : "manual_locked");
      }

      const openStatus = isExamOpenNow_();

      const revOv = props.getProperty("REVIEW_OVERRIDE") || "auto";
      let reviewStatus = false;
      if (revOv === "manual_allowed") reviewStatus = true;
      else if (revOv === "manual_locked") reviewStatus = false;
      else reviewStatus = isReviewWindow();

      return ContentService.createTextOutput(JSON.stringify({
        status: "ok",
        message: "Status ujian & pembahasan berhasil diperbarui di server.",
        examIsOpen: openStatus,
        allowReview: reviewStatus
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // Aksi Reset/Hapus Seluruh Data Siswa dari Spreadsheet (Keep Header + Bank Soal)
    if (d.action === "clearAllData") {
      const authErr = adminAuthError_(d.adminToken);
      if (authErr) return jsonOut_({ status: "error", message: authErr });
      const allSheets = ss.getSheets();
      let clearedSheets = 0;
      let clearedRows = 0;
      allSheets.forEach(function(sh) {
        const sName = sh.getName();
        // LINDUNGI sheet Bank Soal & Kunci Jawaban — JANGAN dihapus
        if (sName === QUESTION_SHEET_NAME) return;
        const lastRow = sh.getLastRow();
        if (lastRow > 1) {
          // Hapus semua baris data siswa (baris 2 s/d terakhir), pertahankan baris header (baris 1)
          sh.deleteRows(2, lastRow - 1);
          clearedSheets++;
          clearedRows += (lastRow - 1);
        }
      });
      return ContentService.createTextOutput(JSON.stringify({
        status: "ok",
        message: "Seluruh data siswa di spreadsheet berhasil dihapus (" + clearedRows + " baris dari " + clearedSheets + " sheet). Bank Soal & Kunci Jawaban tetap utuh.",
        clearedSheets: clearedSheets,
        clearedRows: clearedRows
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // Validasi identitas siswa: nama 2–60 karakter, kelas resmi, absen bilangan bulat 1–40
    const nameClean = String(d.name || "").trim().replace(/\s+/g, " ");
    const classClean = String(d.className || "").trim();
    const absenStr = String(d.absen === undefined || d.absen === null ? "" : d.absen).trim();
    const inputAbsen = parseInt(absenStr, 10);
    if (!nameClean || !classClean || !/^\d+$/.test(absenStr)) {
      return jsonOut_({ status: "error", message: "Data identitas siswa (Nama, Kelas, No. Absen) tidak valid atau kosong." });
    }
    if (nameClean.length < 2 || nameClean.length > 60) {
      return jsonOut_({ status: "error", message: "Nama siswa harus 2–60 karakter." });
    }
    if (inputAbsen < 1 || inputAbsen > 40) {
      return jsonOut_({ status: "error", message: "No. absen harus bilangan bulat 1–40." });
    }

    // 1 KELAS 1 SHEET (XII A, XII B, XII C): kelas di luar daftar ditolak
    const targetSheetName = classClean;
    if (CLASSES.indexOf(targetSheetName) === -1) {
      return jsonOut_({ status: "error", message: "Kelas '" + targetSheetName + "' tidak dikenali. Pilih salah satu: " + CLASSES.join(", ") + "." });
    }

    // Status buka SAMA dengan doGet (isExamOpenNow_): manual_open diterima, manual_closed & di luar jadwal ditolak,
    // kecuali kiriman tertunda (queuedAt jatuh dalam jendela jadwal ujian, <= 7 hari)
    const nowMs = new Date().getTime();
    if (!isExamOpenNow_() && !isQueuedWithinWindow_(d, nowMs)) {
      return jsonOut_({ status: "error", message: "Pengiriman ditolak: ujian sedang tertutup (di luar jadwal Rabu 06:30–16:00 WIB atau ditutup guru). Kiriman tertunda harus memuat queuedAt dalam jadwal ujian." });
    }
    let sheet = ss.getSheetByName(targetSheetName);

    // Parse detail jawaban murid
    let detail = {};
    try {
      detail = typeof d.answersJson === "string" ? JSON.parse(d.answersJson) : (d.answersJson || {});
    } catch(err) {
      detail = {};
    }

    // Hitung nomor-nomor soal yang salah dijawab (Q01 s/d Q30)
    const salahList = [];
    for (let i = 1; i <= TOTAL_QUESTIONS; i++) {
      const qId = "Q" + (i < 10 ? "0" + i : i);
      if (detail[qId] && detail[qId].isCorrect === false) {
        salahList.push(qId);
      }
    }
    // Format durasi pengerjaan rapi (Contoh: 35m 10s)
    const durSec = parseInt(d.durationSec, 10) || 0;
    const durasiFormatted = Math.floor(durSec / 60) + "m " + (durSec % 60) + "s";

    // Nilai DIHITUNG ULANG di server dari jumlah benar (0–30), abaikan academicGrade/totalScore dari klien.
    // Nilai Quiz = benar ÷ 30 × 100 (1 desimal), Status KKM (KKM SMAN 78 = 75) dari nilai ulang ini.
    const correctRaw = parseInt(d.correctCount, 10);
    const correctCount = Math.min(TOTAL_QUESTIONS, Math.max(0, isNaN(correctRaw) ? 0 : correctRaw));
    const grade = Math.round((correctCount / TOTAL_QUESTIONS) * 1000) / 10;
    const statusKKM = grade >= KKM ? "TUNTAS" : "REMEDIAL";
    const salahCount = TOTAL_QUESTIONS - correctCount;
    // Nomor salah dari jawaban harus berjumlah 30 − benar; bila tidak cocok, sel ditandai (tidak konsisten)
    let nomorSalahStr = salahList.length > 0 ? salahList.join(", ") : "Sempurna (0)";
    if (salahList.length !== salahCount) nomorSalahStr += " (tidak konsisten)";
    const sw = parseInt(d.tabSwitches, 10) || 0;
    let tabSwitchStr = "Level 1: JUJUR (0x Tab - Integritas Purna)";
    if (sw === 1) tabSwitchStr = "Level 2: KECURANGAN RINGAN (1x Tab - Toleransi Ringan)";
    else if (sw === 2) tabSwitchStr = "Level 3: TERINDIKASI KECURANGAN (2x Tab - Waspada)";
    else if (sw >= 3 && sw <= 4) tabSwitchStr = "Level 4: CURANG BERAT (" + sw + "x Tab - Peringatan)";
    else if (sw >= 5) tabSwitchStr = "Level 5: CURANG EKSTREM (" + sw + "x Tab - Pelanggaran Berat)";
    if (d.autoSubmitReason === "batas-pelanggaran") tabSwitchStr += " · Kumpul otomatis (batas pelanggaran)";
    if (d.lockdown === "tanpa-fullscreen") tabSwitchStr += " · Tanpa layar penuh";

    const ipClean = String(d.ip || "").trim();

    // =========================================================================
    // JIKA TAB KELAS BELUM ADA: BUAT BARU DENGAN URUTAN TABEL YANG RAPI
    // =========================================================================
    if (!sheet) {
      sheet = ss.insertSheet(targetSheetName);
      sheet.appendRow([
        "No. Absen",
        "Nama Lengkap Siswa",
        "Kelas",
        "Nilai Quiz",
        "Status KKM",
        "Total Skor",
        "Benar",
        "Salah",
        "Nomor Soal Salah",
        "Waktu Pengerjaan",
        "Integritas (Fokus Tab)",
        "Waktu Pengumpulan",
        "Identitas_Perangkat"
      ]);

      // Styling Header: Biru Navy Elegan (#1e40af), Font Putih Tebal
      const headerRange = sheet.getRange(1, 1, 1, 13);
      headerRange.setFontWeight("bold")
                 .setBackground("#1e40af")
                 .setFontColor("#ffffff")
                 .setFontFamily("Arial")
                 .setFontSize(10)
                 .setVerticalAlignment("middle");

      sheet.setRowHeight(1, 35);
      sheet.setFrozenRows(1);
    }

    // =========================================================================
    // ANTI-TIMPA BERBASIS IDENTITAS (NAMA + KELAS + ABSEN, ternormalisasi)
    // =========================================================================
    // IP TIDAK dipakai sebagai kunci: satu sekolah berbagi IP NAT, sehingga IP justru
    // akan menolak siswa lain. Nama yang sama dengan absen berbeda diterima (identitas beda).
    const dataRange = sheet.getDataRange();
    const values = dataRange.getValues();
    const inputKey = identityKey_(nameClean, targetSheetName, inputAbsen);
    let alreadyExists = false;
    let existingReason = "";

    for (let i = 1; i < values.length; i++) {
      if (identityKey_(values[i][1], targetSheetName, values[i][0]) === inputKey) {
        alreadyExists = true;
        existingReason = "Jawaban atas nama '" + nameClean + "' (absen #" + inputAbsen + ") sudah ada di baris " + (i + 1) + " (tidak akan ditimpa)";
        break;
      }
    }

    if (alreadyExists) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "skipped",
        message: existingReason,
        sheet: targetSheetName
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // Masukkan baris baru
    sheet.appendRow([
      inputAbsen,
      neutralizeCell_(nameClean),
      classClean,
      grade,
      statusKKM,
      grade,
      correctCount,
      salahCount,
      nomorSalahStr,
      durasiFormatted,
      tabSwitchStr,
      new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }),
      neutralizeCell_(ipClean)
    ]);

    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.getRange(lastRow, 1).setHorizontalAlignment("center");
      sheet.getRange(lastRow, 2).setHorizontalAlignment("left").setFontWeight("bold");
      sheet.getRange(lastRow, 3).setHorizontalAlignment("center");
      sheet.getRange(lastRow, 4).setHorizontalAlignment("center").setFontWeight("bold").setNumberFormat("0.0");
      sheet.getRange(lastRow, 5).setHorizontalAlignment("center").setFontWeight("bold");
      sheet.getRange(lastRow, 6).setHorizontalAlignment("right").setNumberFormat("0.0");
      sheet.getRange(lastRow, 7, 1, 2).setHorizontalAlignment("center");
      sheet.getRange(lastRow, 9).setHorizontalAlignment("left");
      sheet.getRange(lastRow, 10, 1, 4).setHorizontalAlignment("center");

      // Pewarnaan Status KKM
      const kkmCell = sheet.getRange(lastRow, 5);
      const quizCell = sheet.getRange(lastRow, 4);
      if (statusKKM === "TUNTAS") {
        kkmCell.setBackground("#dcfce7").setFontColor("#15803d").setFontWeight("bold");
        quizCell.setBackground("#f0fdf4");
      } else {
        kkmCell.setBackground("#fee2e2").setFontColor("#b91c1c").setFontWeight("bold");
        quizCell.setBackground("#fef2f2");
      }
      sheet.setRowHeight(lastRow, 28);
    }

    if (lastRow > 2) {
      sheet.getRange(2, 1, lastRow - 1, 13).sort({ column: 1, ascending: true });
    }

    for (let c = 1; c <= 13; c++) {
      sheet.autoResizeColumn(c);
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: "ok",
      message: "Data ujian berhasil disimpan.",
      sheet: targetSheetName
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

// ==========================================================================
// FUNGSI PEMBUAT SHEET "Pertanyaan & Kunci Jawaban" (30 SOAL PAS, PG/PGK/B-S/MJ)
// Kolom "Kunci Jawaban" berisi teks persis dari tabel rekap kunci naskah PAS.
// ==========================================================================
function ensureQuestionBankSheet(ss) {
  let qSheet = ss.getSheetByName(QUESTION_SHEET_NAME);
  if (!qSheet) {
    qSheet = ss.insertSheet(QUESTION_SHEET_NAME); // Ditempatkan di tab akhir agar tidak mengganggu pembacaan tab kelas siswa
  }

  if (qSheet.getLastRow() <= 1) {
    qSheet.clear();

    const headers = [
      "No.",
      "Kode Soal",
      "Tipe",
      "Topik / Materi Fisika",
      "Pertanyaan Soal (ringkas)",
      "Kunci Jawaban",
      "Pembahasan & Konsep Fisika"
    ];
    qSheet.appendRow(headers);

    const headerRange = qSheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight("bold")
               .setBackground("#1e3a8a")
               .setFontColor("#ffffff")
               .setFontFamily("Arial")
               .setFontSize(10)
               .setVerticalAlignment("middle");
    qSheet.setRowHeight(1, 35);
    qSheet.setFrozenRows(1);

    const masterData = [
  [1, "Q01", "PG", "Medan Magnet Kawat Lurus", "Sebuah stasiun pengisian kendaraan listrik umum (SPKLU) menggunakan kabel penghantar vertikal yang dialiri arus searah 20 A ke arah atas...", "B", "Jawaban: B. B = μ0·I/(2πa) = (4π × 10⁻⁷ × 20)/(2π × 4 × 10⁻²) = 1,0 × 10⁻⁴ T. Dengan kaidah tangan kanan (ibu jari ke atas mengikuti arus), di sebelah timur kabel keempat jari mengarah masuk bidang gambar (ke arah utara)."],
  [2, "Q02", "PGK", "Medan Magnet Kawat Melingkar & Solenoida", "Teknologi pengisian daya nirkabel (Qi2) memanfaatkan kumparan kawat melingkar datar; berdasarkan prinsip kemagnetan kawat melingkar dan solenoida, pilihlah tiga pernyataan yang benar...", "Pernyataan 2, 3, 4", "Jawaban: Pernyataan 2, 3, dan 4. Medan magnet pusat kawat melingkar Bp = μ0·I·N/(2a) sehingga Bp ∝ N (pernyataan 2 benar, 1 salah). Pada solenoida berinti bahan Bs = μr·μ0·I·N/l sehingga Bs ∝ μr dan Bs ∝ 1/l (pernyataan 3 & 4 benar). Medan di ujung solenoida adalah setengah dari pusatnya (pernyataan 5 salah)."],
  [3, "Q03", "B-S", "Medan Magnet Toroida", "Dalam pengembangan reaktor fusi (Tokamak), kumparan berbentuk donat yang disebut toroida digunakan untuk mengurung plasma. Tentukan kebenaran pernyataan berikut...", "B – S – B", "Jawaban: Benar – Salah – Benar. Medan magnet terkurung konsentris di dalam rongga toroida (1 benar). B = μ0·I·N/(2πR) berbanding terbalik dengan R (2 salah). Jika N dan R sama-sama dijadikan 2× lipat, besar B tetap (3 benar)."],
  [4, "Q04", "PG", "Gaya Lorentz pada Kawat Berarus", "Pada pengujian purwarupa peluncur elektromagnetik (railgun), batang penghantar lurus 50 cm dialiri arus 8 A dalam medan magnet homogen 0,4 T...", "B", "Jawaban: B. F = B·I·L·sin 30° = 0,4 × 8 × 0,5 × 0,5 = 0,8 N."],
  [5, "Q05", "PGK", "Gaya Lorentz pada Muatan (Proton)", "Terapi proton memanfaatkan medan magnet homogen untuk membelokkan berkas proton yang ditembakkan lurus ke kanan. Pilihlah tiga pernyataan yang benar...", "Pernyataan 1, 3, 4", "Jawaban: Pernyataan 1, 3, dan 4. Kaidah tangan kanan untuk muatan positif menghasilkan gaya Lorentz ke atas sehingga lintasan melengkung berlawanan arah jarum jam (1 benar). Gaya Lorentz tegak lurus kecepatan sehingga kelajuan dan energi kinetik tetap (3 benar). R = m·v/(q·B), memperbesar B memperkecil R (4 benar)."],
  [6, "Q06", "MJ", "Penerapan Gaya Lorentz", "Konsep gaya Lorentz diterapkan pada berbagai perangkat elektronik dan transportasi. Jodohkan peralatan teknologi pada lajur kiri dengan prinsip kerjanya...", "1→C, 2→D, 3→A", "Jawaban: 1 → C, 2 → D, 3 → A. Speaker dinamis menggetarkan membran melalui gaya Lorentz arus AC (C); galvanometer memakai kopel gaya Lorentz yang diimbangi pegas spiral (D); kereta Maglev memakai interaksi elektromagnetik superkonduktor dan kumparan pemandu (A)."],
  [7, "Q07", "PG", "Fluks Magnetik", "Satelit nano memiliki panel sensor magnetik 200 cm² di medan magnet homogen 5 × 10⁻⁵ T. Setelah bermanuver, sudut antara bidang panel dan garis medan menjadi 30°. Fluks magnetik...", "C", "Jawaban: C. Sudut antara garis normal bidang dan medan magnet θ = 90° − 30° = 60°. Φ = B·A·cos 60° = (5 × 10⁻⁵)(2 × 10⁻²)(0,5) = 5,0 × 10⁻⁷ Wb."],
  [8, "Q08", "B-S", "Hukum Lenz", "Sistem keamanan pintu rumah pintar menggunakan magnet permanen dan kumparan detektor. Ketika kutub Utara magnet mendekati kumparan, tentukan kebenaran pernyataan berikut...", "B – S – B", "Jawaban: Benar – Salah – Benar. Menurut Hukum Lenz, kumparan membentuk kutub Utara untuk menolak kutub Utara yang mendekat (1 benar). Saat magnet diam, ΔΦ = 0 sehingga arus induksi nol (2 salah). Saat ditarik menjauh dengan cepat, arah arus berbalik dan besarnya lebih kuat (3 benar)."],
  [9, "Q09", "PG", "GGL Induksi Faraday", "Kumparan uji 200 lilitan dengan luas 50 cm²; induksi magnetik berubah linear dari 0,1 T menjadi 0,6 T dalam 0,02 s. Besar GGL induksi rata-rata...", "C", "Jawaban: C. |ε| = N·A·(ΔB/Δt) = 200 × (50 × 10⁻⁴) × (0,6 − 0,1)/0,02 = 1,0 × 25 = 25 V."],
  [10, "Q10", "PGK", "Hukum Faraday & Grafik Φ–t", "Kumparan generator mikro 100 lilitan diuji dengan grafik Φ–t (lihat naskah). Pilihlah tiga pernyataan yang benar...", "Pernyataan 1, 3, 4", "Jawaban: Pernyataan 1, 3, dan 4. Selang 0–0,2 s: |ε1| = 100 × (0,04/0,2) = 20 V (1 benar). Selang 0,2–0,5 s: ΔΦ = 0 sehingga ε2 = 0 (2 salah). Selang 0,5–0,6 s: |ε3| = 100 × (0,04/0,1) = 40 V = 2|ε1| dengan polaritas berlawanan karena fluks menurun (3 & 4 benar)."],
  [11, "Q11", "MJ", "Generator AC & DC", "Generator listrik mengubah energi mekanik menjadi energi listrik. Jodohkan komponen/karakteristik generator pada lajur kiri dengan penjelasan yang tepat pada lajur kanan...", "1→C, 2→A, 3→D", "Jawaban: 1 → C, 2 → A, 3 → D. Cincin luncur mempertahankan keluaran AC (C); komutator/cincin belah menyearahkan arus luar (A); keluaran generator AC berbentuk sinusoidal bolak-balik (D)."],
  [12, "Q12", "PG", "GGL Maksimum Generator AC", "PLTMH menggunakan generator AC 500 lilitan, luas penampang 0,04 m², medan 0,25 T, dan kecepatan sudut tetap 100 rad/s. GGL induksi maksimum...", "D", "Jawaban: D. εmaks = N·B·A·ω = 500 × 0,25 × 0,04 × 100 = 500 V."],
  [13, "Q13", "B-S", "Motor Listrik Arus Searah", "Motor listrik arus searah (brushed DC) masih banyak digunakan sebagai aktuator mekanis. Tentukan kebenaran pernyataan berikut...", "B – B – S", "Jawaban: Benar – Benar – Salah. Motor listrik mengubah energi listrik menjadi mekanik melalui kopel gaya Lorentz (1 benar); cincin belah membalik arus kumparan tiap setengah putaran agar torsi tetap searah (2 benar); tanpa cincin belah, kumparan tidak dapat berputar penuh satu arah (3 salah)."],
  [14, "Q14", "PG", "Transformator", "Adaptor pengisi daya laptop menggunakan transformator step-down dari 220 V menjadi 20 V. Arus sekunder 4,4 A dan efisiensi 80%. Besar kuat arus primer...", "C", "Jawaban: C. η = (Vs·Is)/(Vp·Ip) ⇒ 0,8 = (20 × 4,4)/(220 × Ip) ⇒ Ip = 0,50 A."],
  [15, "Q15", "PGK", "Rugi-Rugi Daya Transformator", "Pusat data kecerdasan buatan (AI) membutuhkan transformator dengan efisiensi sangat tinggi. Analisislah faktor penyebab rugi-rugi daya dan upaya meminimalkannya; pilihlah tiga pernyataan yang benar...", "Pernyataan 1, 2, 3", "Jawaban: Pernyataan 1, 2, dan 3. Efek Joule (I²R) ditekan dengan kawat berhambatan jenis rendah (1 benar); arus Eddy ditekan dengan inti berlaminasi (2 benar); rugi histeresis ditekan dengan inti feromagnetik lunak (3 benar)."],
  [16, "Q16", "PG", "Nilai Efektif Tegangan & Arus AC", "Inverter panel surya menghasilkan V(t) = 220√2 sin(100πt) volt, dihubungkan ke pemanas resistif R = 44 Ω. Nilai Vef dan Im...", "B", "Jawaban: B. Vm = 220√2 V sehingga Vef = Vm/√2 = 220 V dan Im = Vm/R = 220√2/44 = 5√2 A."],
  [17, "Q17", "B-S", "Fase Arus & Tegangan pada R, L, C", "Dalam perancangan rangkaian penapis sinyal (filter) pada perangkat audio dan catu daya AC, tentukan kebenaran pernyataan-pernyataan berikut...", "B – S – B", "Jawaban: Benar – Salah – Benar. Pada resistor murni V dan I sefase (1 benar); pada induktor murni tegangan mendahului arus 90° (2 salah); pada kapasitor murni arus mendahului tegangan 90° (3 benar)."],
  [18, "Q18", "PG", "Osiloskop: Vpp & Frekuensi", "Siswa mengamati sinyal bolak-balik dengan osiloskop: 2 V/div dan 5 ms/div. Satu gelombang penuh memiliki tinggi 4 kotak dan panjang 4 kotak. Nilai Vpp dan frekuensi...", "C", "Jawaban: C. Vpp = 4 div × 2 V/div = 8 V. T = 4 div × 5 ms/div = 20 ms = 0,02 s, sehingga f = 1/T = 50 Hz."],
  [19, "Q19", "MJ", "Besaran Arus AC", "Sistem kelistrikan arus bolak-balik melibatkan berbagai besaran fisis. Jodohkan istilah besaran arus AC pada lajur kiri dengan definisi serta satuan SI yang tepat pada lajur kanan...", "1→C, 2→E, 3→A, 4→B", "Jawaban: 1 → C, 2 → E, 3 → A, 4 → B. Impedansi (Z) hambatan total dalam Ω (C); reaktansi induktif (XL) hambatan induktor dalam Ω (E); daya aktif (P) daya berguna dalam W (A); faktor daya (cos φ) rasio daya aktif terhadap daya tampak, tak bersatuan (B)."],
  [20, "Q20", "PG", "Reaktansi Induktif & Kapasitif", "Rangkaian crossover pasif menggunakan induktor L = 0,2 H dan kapasitor C = 50 μF pada ω = 200 rad/s. Nilai XL dan XC berturut-turut...", "A", "Jawaban: A. XL = ω·L = 200 × 0,2 = 40 Ω; XC = 1/(ω·C) = 1/(200 × 50 × 10⁻⁶) = 100 Ω."],
  [21, "Q21", "PG", "Impedansi Rangkaian RLC Seri", "Modul rangkaian seri RLC dengan R = 60 Ω, reaktansi induktif XL = 110 Ω, dan reaktansi kapasitif XC = 30 Ω. Besar impedansi total (Z)...", "B", "Jawaban: B. Z = √[R² + (XL − XC)²] = √[60² + (110 − 30)²] = √(3.600 + 6.400) = 100 Ω."],
  [22, "Q22", "PGK", "Sifat Kelistrikan Rangkaian RLC", "Dalam eksperimen rangkaian seri RLC: R = 30 Ω, XL = 20 Ω, XC = 60 Ω. Analisislah sifat kelistrikan rangkaian dengan memilih tiga pernyataan yang benar...", "Pernyataan 1, 3, 4", "Jawaban: Pernyataan 1, 3, dan 4. Karena XC > XL (60 Ω > 20 Ω), rangkaian bersifat kapasitif dengan arus mendahului tegangan (1 benar, 2 salah). Z = √[30² + (20 − 60)²] = 50 Ω dan cos φ = R/Z = 0,6 (3 benar). Menaikkan frekuensi menaikkan XL dan menurunkan XC hingga XL = XC (4 benar)."],
  [23, "Q23", "PG", "Arus & Tegangan Efektif RLC", "Rangkaian seri R = 30 Ω, XL = 70 Ω, dan XC = 30 Ω dihubungkan ke sumber Vef = 100 V. Kuat arus efektif (Ief) dan jatuh tegangan efektif pada induktor (VL) berturut-turut...", "D", "Jawaban: D. Z = √[30² + (70 − 30)²] = 50 Ω. Ief = Vef/Z = 100/50 = 2 A, sehingga VL = Ief·XL = 2 × 70 = 140 V."],
  [24, "Q24", "PGK", "Daya pada Rangkaian AC", "Beban industri dimodelkan sebagai rangkaian RLC seri dengan R = 80 Ω, Z = 100 Ω, dan Vef = 200 V. Analisislah parameter daya dengan memilih tiga pernyataan yang benar...", "Pernyataan 1, 2, 3", "Jawaban: Pernyataan 1, 2, dan 3. cos φ = R/Z = 80/100 = 0,8 (1 benar). Ief = 200/100 = 2 A sehingga daya tampak S = Vef·Ief = 400 VA (2 benar). Daya nyata P = S·cos φ = 400 × 0,8 = 320 W (3 benar)."],
  [25, "Q25", "B-S", "Diagram Fasor RLC Seri", "Diagram fasor digunakan untuk memvisualisasikan beda sudut fase pada rangkaian seri RLC saat kapasitif (VC > VL). Tentukan kebenaran pernyataan berikut...", "B – B – S", "Jawaban: Benar – Benar – Salah. Fasor VR searah dengan arus I (1 benar). Saat kapasitif (VC > VL), fasor tegangan total V berada di kuadran IV (2 benar). Fasor VL (+90°) dan VC (−90°) berlawanan arah 180° (3 salah)."],
  [26, "Q26", "MJ", "Pergeseran Fase Komponen AC", "Setiap komponen pasif dalam rangkaian arus bolak-balik menggeser fase arus terhadap tegangannya. Jodohkan komponen pada lajur kiri dengan pergeseran fase (θ) yang tepat pada lajur kanan...", "1→C, 2→A, 3→D", "Jawaban: 1 → C, 2 → A, 3 → D. Resistor murni θ = 0° (C); kapasitor murni arus mendahului tegangan θ = +90° (A); induktor murni arus tertinggal tegangan θ = −90° (D)."],
  [27, "Q27", "B-S", "Syarat Resonansi RLC Seri", "Fenomena resonansi listrik merupakan fondasi sistem komunikasi nirkabel. Tentukan kebenaran pernyataan berikut terkait syarat-syarat fisis resonansi pada rangkaian seri RLC...", "B – B – S", "Jawaban: Benar – Benar – Salah. Syarat resonansi XL = XC (1 benar); impedansi minimum Z = R sehingga arus maksimum (2 benar); saat resonansi φ = 0° dan cos φ = 1 (3 salah)."],
  [28, "Q28", "PG", "Frekuensi Resonansi", "Sirkuit penala pada perangkat Internet of Things (IoT) tersusun dari rangkaian seri RLC dengan L = 25 mH dan C = 40 μF. Besar frekuensi resonansi (fr)...", "B", "Jawaban: B. fr = 1/(2π√(L·C)) = 1/(2π√(25 × 10⁻³ × 40 × 10⁻⁶)) = 1/(2π × 10⁻³) = 500/π Hz."],
  [29, "Q29", "PGK", "Prinsip Tuning LC Resonan", "Gerbang tol nirsentuh (MLFF) dan penerima radio bekerja berdasarkan prinsip tuning menggunakan sirkuit LC resonan. Analisislah prinsip kerja tuning dengan memilih tiga pernyataan yang benar...", "Pernyataan 1, 2, 3", "Jawaban: Pernyataan 1, 2, dan 3. Tuning menyamakan frekuensi alami LC dengan frekuensi pemancar (1 benar) sehingga arus sinyal maksimum (2 benar), sedangkan sinyal pemancar lain teredam impedansi besar (3 benar). Saat resonansi XL = XC ≠ 0 (4 salah) dan memperbesar C menurunkan fr (5 salah)."],
  [30, "Q30", "PG", "Menentukan Kapasitor pada Resonansi", "Penala sinyal suar darurat memancarkan gelombang pada f = 10⁶/π Hz. Induktor tetap L = 2,5 mH tersedia. Agar beresonansi, kapasitor variabel (C) harus diatur pada nilai...", "C", "Jawaban: C. fr = 1/(2π√(LC)) ⇒ 10⁶/π = 1/(2π√(2,5 × 10⁻³ · C)) ⇒ 10¹² = 1/(4 × 2,5 × 10⁻³ · C) = 1/(10⁻² · C) ⇒ C = 10⁻¹⁰ F = 100 pF."]
    ];

    const startRow = 2;
    const numRows = masterData.length;
    qSheet.getRange(startRow, 1, numRows, headers.length).setValues(masterData);

    qSheet.getRange(startRow, 1, numRows, 1).setHorizontalAlignment("center");
    qSheet.getRange(startRow, 2, numRows, 1).setHorizontalAlignment("center").setFontWeight("bold");
    qSheet.getRange(startRow, 3, numRows, 1).setHorizontalAlignment("center");
    qSheet.getRange(startRow, 4, numRows, 1).setHorizontalAlignment("left");
    qSheet.getRange(startRow, 5, numRows, 1).setHorizontalAlignment("left").setWrap(true);
    qSheet.getRange(startRow, 6, numRows, 1).setHorizontalAlignment("center").setFontWeight("bold").setBackground("#f1f5f9").setWrap(true);
    qSheet.getRange(startRow, 7, numRows, 1).setHorizontalAlignment("left").setWrap(true);

    qSheet.setColumnWidth(1, 45);
    qSheet.setColumnWidth(2, 85);
    qSheet.setColumnWidth(3, 60);
    qSheet.setColumnWidth(4, 200);
    qSheet.setColumnWidth(5, 380);
    qSheet.setColumnWidth(6, 180);
    qSheet.setColumnWidth(7, 420);

    for (let r = startRow; r < startRow + numRows; r++) {
      if (r % 2 === 0) {
        qSheet.getRange(r, 1, 1, 5).setBackground("#fafafa");
        qSheet.getRange(r, 7, 1, 1).setBackground("#fafafa");
      }
    }
  }
  return qSheet;
}

function doGet(e) {
  try {
    const ss = getSpreadsheet_();

    const props = PropertiesService.getScriptProperties();

    // Terima instruksi kontrol status ujian via GET parameter (bebas kendala CORS peramban)
    if (e && e.parameter && e.parameter.action === "setExamConfig") {
      const authErr = adminAuthError_(e.parameter.adminToken);
      if (authErr) return jsonOut_({ status: "error", message: authErr });
      if (e.parameter.override !== undefined) {
        props.setProperty("EXAM_OVERRIDE", String(e.parameter.override));
      }
      if (e.parameter.isOpen !== undefined) {
        props.setProperty("EXAM_OVERRIDE", e.parameter.isOpen === "true" ? "manual_open" : "manual_closed");
      }
      if (e.parameter.overrideReview !== undefined) {
        props.setProperty("REVIEW_OVERRIDE", String(e.parameter.overrideReview));
      }
      if (e.parameter.allowReview !== undefined) {
        props.setProperty("REVIEW_OVERRIDE", e.parameter.allowReview === "true" ? "manual_allowed" : "manual_locked");
      }
    }

    // Aksi Reset/Hapus Seluruh Data Siswa via GET parameter (CORS-friendly)
    if (e && e.parameter && e.parameter.action === "clearAllData") {
      const authErr = adminAuthError_(e.parameter.adminToken);
      if (authErr) return jsonOut_({ status: "error", message: authErr });
      const allSheets = ss.getSheets();
      let clearedSheets = 0;
      let clearedRows = 0;
      allSheets.forEach(function(sh) {
        const sName = sh.getName();
        if (sName === QUESTION_SHEET_NAME) return;
        const lastRow = sh.getLastRow();
        if (lastRow > 1) {
          sh.deleteRows(2, lastRow - 1);
          clearedSheets++;
          clearedRows += (lastRow - 1);
        }
      });
      return ContentService.createTextOutput(JSON.stringify({
        status: "ok",
        message: "Seluruh data siswa di spreadsheet berhasil dihapus.",
        clearedSheets: clearedSheets,
        clearedRows: clearedRows
      })).setMimeType(ContentService.MimeType.JSON);
    }

    const overrideMode = props.getProperty("EXAM_OVERRIDE") || "auto";
    const examIsOpen = isExamOpenNow_();

    const reviewOverride = props.getProperty("REVIEW_OVERRIDE") || "auto";
    let allowReview = false;
    if (reviewOverride === "manual_allowed") {
      allowReview = true;
    } else if (reviewOverride === "manual_locked") {
      allowReview = false;
    } else {
      // Otomatis: pembahasan terbuka pada EXAM_DATE pukul 16:00 WIB dan seterusnya (terkunci bila EXAM_DATE kosong)
      allowReview = isReviewWindow();
    }

    // IP perangkat siswa (kolom 13) TIDAK dikirim ke pembaca anonim: hanya bila token admin valid.
    // Jumlah & urutan kolom tetap (sel kolom 13 dikosongkan), sehingga parser klien tidak berubah.
    const includeIp = !adminAuthError_(e && e.parameter ? e.parameter.adminToken : "");
    const allRows = [];
    ss.getSheets().forEach(sh => {
      if (sh.getName() === QUESTION_SHEET_NAME) return;
      const vals = sh.getDataRange().getValues();
      if (vals.length > 1) {
        for (let i = 1; i < vals.length; i++) {
          const rowAbsen = parseInt(vals[i][0], 10);
          const rowName = String(vals[i][1] || "").trim();
          const rowClass = String(vals[i][2] || "").trim();
          // Hanya sertakan baris siswa valid (nama ada, kelas ada, absen valid, bukan tester)
          if (!isNaN(rowAbsen) && rowName && rowName.length >= 2 && !rowName.includes("#NUM!") && !/tester|penguji/i.test(rowName)) {
            const row = vals[i].slice();
            if (!includeIp && row.length > 12) row[12] = "";
            allRows.push(row);
          }
        }
      }
    });
    return ContentService.createTextOutput(JSON.stringify({
      status: "active",
      examIsOpen: examIsOpen,
      allowReview: allowReview,
      overrideMode: overrideMode,
      reviewOverrideMode: reviewOverride,
      totalSheets: ss.getSheets().length,
      totalRecords: allRows.length,
      rows: allRows
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
