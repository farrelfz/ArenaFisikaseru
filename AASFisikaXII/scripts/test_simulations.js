// ==========================================================================
// TEST SUITE SIMULASI BERBAGAI KONDISI AAS FISIKA XII SMAN 78
// Skor murni 0–100 (tanpa bonus kecepatan), jadwal Rabu 06:30–16:00 WIB,
// kelas XII A–C, identitas (nama+kelas+absen), dan batas pelanggaran.
// ==========================================================================

const fs = require('fs');

// Mock Browser Environment
const storage = {};
global.localStorage = {
  getItem: (k) => (k in storage ? storage[k] : null),
  setItem: (k, v) => { storage[k] = String(v); },
  removeItem: (k) => { delete storage[k]; },
  clear: () => { Object.keys(storage).forEach(k => delete storage[k]); }
};
global.sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.window = { addEventListener: () => {}, scrollTo: () => {} };

const elements = {};
global.document = {
  getElementById: (id) => {
    if (!elements[id]) {
      elements[id] = {
        innerHTML: "",
        textContent: "",
        value: (id === "lb-class-filter" ? "ALL" : ""),
        style: {},
        classList: {
          add: () => {},
          remove: () => {},
          contains: () => false
        }
      };
    }
    return elements[id];
  },
  querySelectorAll: () => [],
  addEventListener: () => {}
};

// Muat komponen sistem
const diagrams = require('../js/data/diagrams.js');
Object.assign(global, diagrams);
const { MASTER_QUESTIONS } = require('../js/data/questions.js');
global.MASTER_QUESTIONS = MASTER_QUESTIONS;
const { CONFIG } = require('../js/config.js');
global.CONFIG = CONFIG;
const { State } = require('../js/state.js');
global.State = State;
const { Utils } = require('../js/utils/helpers.js');
global.Utils = Utils;
const { LeaderboardModule } = require('../js/modules/leaderboard.js');
const { ExamModule } = require('../js/modules/exam.js');
const { SpreadsheetService: RealSpreadsheet } = require('../js/modules/spreadsheet.js');
const { TeacherExcelExport } = require('../js/modules/teacherExcelExport.js');
const { TeacherAdminModule } = require('../js/modules/teacherAdmin.js');
// Modul di bawah ini mengacu ke global (seperti di browser)
global.LeaderboardModule = LeaderboardModule;
global.ExamModule = ExamModule;
global.TeacherExcelExport = TeacherExcelExport;

const results = [];

function assert(name, condition, details = "") {
  if (condition) {
    results.push({ name, status: "PASS", details });
    console.log(`  ✅ [PASS] ${name}`);
  } else {
    results.push({ name, status: "FAIL", details });
    console.error(`  ❌ [FAIL] ${name} -> ${details}`);
  }
}

// Nilai akademik seperti di exam.js: benar ÷ 30 × 100, 1 desimal
const nilaiOf = (benar) => Number(((benar / CONFIG.TOTAL_QUESTIONS) * 100).toFixed(1));

// Jawaban benar & salah per tipe, dibentuk dari kunci sesi (hasil _withKey)
function jawabanBenar(q) {
  if (q.type === 'pgk') return [...q.correctSet];
  if (q.type === 'bs') return [...q.correctBools];
  if (q.type === 'mj') return [...q.correctPairs];
  return q.correctIndex;
}
function jawabanSalah(q) {
  if (q.type === 'pgk') {
    const luar = [0, 1, 2, 3, 4].filter(i => !q.correctSet.includes(i));
    const out = [...q.correctSet];
    out[0] = luar[0];
    return out;
  }
  if (q.type === 'bs') { const out = [...q.correctBools]; out[0] = !out[0]; return out; }
  if (q.type === 'mj') { const out = [...q.correctPairs]; out[0] = (out[0] + 1) % 5; return out; }
  return (q.correctIndex + 1) % 5;
}

// Jawaban untuk tepat `benarCount` butir pertama benar, sisanya salah
function jawabanSesi(keyed, benarCount) {
  const answers = {};
  keyed.forEach((q, i) => { answers[i] = i < benarCount ? jawabanBenar(q) : jawabanSalah(q); });
  return answers;
}

async function main() {
  console.log("\n=======================================================");
  console.log("🚀 MEMULAI SIMULASI & UJI KONDISI BATAS (EDGE CASES)");
  console.log("=======================================================\n");

  const N = CONFIG.TOTAL_QUESTIONS;

  // --------------------------------------------------------------------------
  // TEST 1: NILAI MURNI 0–100 (TANPA BONUS KECEPATAN)
  // --------------------------------------------------------------------------
  console.log("1. UJI NILAI MURNI 0–100 (TANPA BONUS):");
  {
    assert("Konstanta: MAX_TOTAL_SCORE = 100", CONFIG.MAX_TOTAL_SCORE === 100, `Got: ${CONFIG.MAX_TOTAL_SCORE}`);
    assert("Konstanta BASE_POINTS_PER_QUESTION sudah dihapus", CONFIG.BASE_POINTS_PER_QUESTION === undefined, `Got: ${CONFIG.BASE_POINTS_PER_QUESTION}`);
    assert("Konstanta MAX_SPEED_BONUS sudah dihapus", CONFIG.MAX_SPEED_BONUS === undefined, `Got: ${CONFIG.MAX_SPEED_BONUS}`);

    assert("30 benar = nilai 100.0", nilaiOf(N) === 100, `Got: ${nilaiOf(N)}`);
    assert("23 benar = nilai 76.7", nilaiOf(23) === 76.7, `Got: ${nilaiOf(23)}`);
    assert("22 benar = nilai 73.3", nilaiOf(22) === 73.3, `Got: ${nilaiOf(22)}`);
    assert("0 benar = nilai 0.0", nilaiOf(0) === 0, `Got: ${nilaiOf(0)}`);

    let ok = true;
    const galat = [];
    for (let b = 0; b <= N; b++) {
      const v = nilaiOf(b);
      if (v < 0 || v > CONFIG.MAX_TOTAL_SCORE || v !== Number((b / N * 100).toFixed(1))) { ok = false; galat.push(b); }
    }
    assert("Nilai 0..30 benar selalu di rentang 0–100 dengan 1 desimal", ok, `Galat pada: ${galat.join(',')}`);
  }

  // --------------------------------------------------------------------------
  // TEST 2: THRESHOLD KKM & TIER KEMAGNETAN
  // --------------------------------------------------------------------------
  console.log("\n2. UJI THRESHOLD KKM & TIER KEMAGNETAN:");
  {
    assert("Batas KKM = 23 benar dari 30 soal", CONFIG.MIN_CORRECT_FOR_KKM === 23, `Got: ${CONFIG.MIN_CORRECT_FOR_KKM}`);
    assert("22 Benar (73.3) berstatus REMEDIAL (< 75.0)", nilaiOf(22) < CONFIG.ACADEMIC_KKM, `Grade: ${nilaiOf(22)}`);
    assert("23 Benar (76.7) berstatus TUNTAS KKM (>= 75.0)", nilaiOf(23) >= CONFIG.ACADEMIC_KKM, `Grade: ${nilaiOf(23)}`);

    assert("Nilai 100 = EINSTEIN", LeaderboardModule.getTier(100).name === "EINSTEIN");
    assert("Nilai 95 = EINSTEIN", LeaderboardModule.getTier(95).name === "EINSTEIN");
    assert("Nilai 92 = NEWTON", LeaderboardModule.getTier(92).name === "NEWTON");
    assert("Nilai 85 = NEWTON", LeaderboardModule.getTier(85).name === "NEWTON");
    assert("Nilai 80 = MAXWELL", LeaderboardModule.getTier(80).name === "MAXWELL");
    assert("Nilai 75 = MAXWELL", LeaderboardModule.getTier(75).name === "MAXWELL");
    assert("Nilai 70 = GALILEO", LeaderboardModule.getTier(70).name === "GALILEO");
    assert("Nilai 60 = GALILEO", LeaderboardModule.getTier(60).name === "GALILEO");
    assert("Nilai 55 = ARCHIMEDES", LeaderboardModule.getTier(55).name === "ARCHIMEDES");
    assert("Nilai 0 = ARCHIMEDES", LeaderboardModule.getTier(0).name === "ARCHIMEDES");
  }

  // --------------------------------------------------------------------------
  // TEST 3: INTEGRITAS PINDAH TAB (ANTI-CHEAT CLASSIFICATION)
  // --------------------------------------------------------------------------
  console.log("\n3. UJI 5 TINGKAT INTEGRITAS ALIRAN (ANTI-CHEAT):");
  {
    assert("0x Tab = JUJUR", LeaderboardModule.getFairPlayBadge(0).includes("JUJUR (0x)"));
    assert("1x Tab = KECURANGAN RINGAN", LeaderboardModule.getFairPlayBadge(1).includes("KECURANGAN RINGAN (1x)"));
    assert("2x Tab = TERINDIKASI KECURANGAN", LeaderboardModule.getFairPlayBadge(2).includes("TERINDIKASI KECURANGAN (2x)"));
    assert("3x Tab = CURANG BERAT (3x)", LeaderboardModule.getFairPlayBadge(3).includes("CURANG BERAT (3x)"));
    assert("4x Tab = CURANG BERAT (4x)", LeaderboardModule.getFairPlayBadge(4).includes("CURANG BERAT (4x)"));
    assert("5x Tab = CURANG EKSTREM (5x)", LeaderboardModule.getFairPlayBadge(5).includes("CURANG EKSTREM (5x)"));
    assert("10x Tab = CURANG EKSTREM (10x)", LeaderboardModule.getFairPlayBadge(10).includes("CURANG EKSTREM (10x)"));
  }

  // --------------------------------------------------------------------------
  // TEST 4: JADWAL (RABU 06:30–16:00 WIB), PEMBAHASAN, DAN KELAS
  // 2026-12-01 = Selasa, 2026-12-02 = Rabu, 2026-12-03 = Kamis, 2026-12-06 = Minggu
  // --------------------------------------------------------------------------
  console.log("\n4. UJI JADWAL UJIAN, PEMBAHASAN & KELAS:");
  {
    const wib = (s) => new Date(`${s}+07:00`);
    assert("Kelas = 3 (XII A, XII B, XII C)", JSON.stringify(CONFIG.CLASSES) === JSON.stringify(["XII A", "XII B", "XII C"]), `Got: ${JSON.stringify(CONFIG.CLASSES)}`);
    assert("Selasa 08:00 WIB: ujian tutup", Utils.isWithinExamSchedule(wib("2026-12-01T08:00:00")) === false);
    assert("Rabu 06:29 WIB: ujian tutup", Utils.isWithinExamSchedule(wib("2026-12-02T06:29:00")) === false);
    assert("Rabu 06:30 WIB: ujian BUKA", Utils.isWithinExamSchedule(wib("2026-12-02T06:30:00")) === true);
    assert("Rabu 15:59 WIB: ujian masih BUKA", Utils.isWithinExamSchedule(wib("2026-12-02T15:59:00")) === true);
    assert("Rabu 16:00 WIB: ujian TUTUP", Utils.isWithinExamSchedule(wib("2026-12-02T16:00:00")) === false);
    assert("Kamis 10:00 WIB: ujian tutup", Utils.isWithinExamSchedule(wib("2026-12-03T10:00:00")) === false);
    assert("Minggu 10:00 WIB: ujian tutup", Utils.isWithinExamSchedule(wib("2026-12-06T10:00:00")) === false);

    // EXAM_DATE kosong (bawaan): pembahasan TERKUNCI sampai guru membukanya manual
    CONFIG.EXAM_DATE = '';
    assert("EXAM_DATE kosong: pembahasan Rabu 16:00 WIB tetap TERKUNCI", Utils.isReviewWindow(wib("2026-12-02T16:00:00")) === false);
    assert("EXAM_DATE kosong: pembahasan Kamis 09:00 WIB tetap TERKUNCI", Utils.isReviewWindow(wib("2026-12-03T09:00:00")) === false);
    assert("EXAM_DATE kosong: pembahasan Minggu 23:59 WIB tetap TERKUNCI", Utils.isReviewWindow(wib("2026-12-06T23:59:00")) === false);

    // EXAM_DATE = 2026-12-09 (Rabu): ujian hanya pada tanggal itu; pembahasan mulai 16:00 tanggal itu
    CONFIG.EXAM_DATE = '2026-12-09';
    assert("EXAM_DATE 9 Des: Rabu 2 Des 10:00 ujian TUTUP", Utils.isWithinExamSchedule(wib("2026-12-02T10:00:00")) === false);
    assert("EXAM_DATE 9 Des: 06:30 WIB ujian BUKA", Utils.isWithinExamSchedule(wib("2026-12-09T06:30:00")) === true);
    assert("EXAM_DATE 9 Des: 15:59 WIB ujian BUKA", Utils.isWithinExamSchedule(wib("2026-12-09T15:59:00")) === true);
    assert("EXAM_DATE 9 Des: 16:00 WIB ujian TUTUP", Utils.isWithinExamSchedule(wib("2026-12-09T16:00:00")) === false);
    assert("EXAM_DATE 9 Des: Rabu 16 Des ujian TUTUP", Utils.isWithinExamSchedule(wib("2026-12-16T10:00:00")) === false);
    assert("EXAM_DATE 9 Des: Kamis 3 Des pembahasan TERKUNCI", Utils.isReviewWindow(wib("2026-12-03T16:00:00")) === false);
    assert("EXAM_DATE 9 Des: 15:59 pembahasan TERKUNCI", Utils.isReviewWindow(wib("2026-12-09T15:59:00")) === false);
    assert("EXAM_DATE 9 Des: 16:00 pembahasan TERBUKA", Utils.isReviewWindow(wib("2026-12-09T16:00:00")) === true);
    assert("EXAM_DATE 9 Des: Kamis 10 Des pembahasan TERBUKA", Utils.isReviewWindow(wib("2026-12-10T09:00:00")) === true);
    assert("EXAM_DATE 9 Des: Rabu 16 Des pembahasan TERBUKA (seterusnya)", Utils.isReviewWindow(wib("2026-12-16T09:00:00")) === true);
    CONFIG.EXAM_DATE = '';
  }

  // --------------------------------------------------------------------------
  // TEST 5: SIMULASI PERLINDUNGAN ANTI-TIMPA (SPREADSHEET LOGIC)
  // --------------------------------------------------------------------------
  // Identitas siswa = NAMA + NOMOR ABSEN. IP bersama (NAT sekolah) TIDAK boleh menolak siswa lain.
  console.log("\n5. UJI ANTI-TIMPA / DUPLIKASI SPREADSHEET (NAMA+ABSEN, IP TIDAK MEMBLOKIR):");
  {
    const existingSheetData = [
      ["No. Absen", "Nama Lengkap", "Kelas", "Nilai", "KKM", "Skor", "Benar", "Salah", "SalahNo", "Waktu", "Integritas", "Timestamp", "IP"],
      [1, "Farrel Fauzan", "XII A", 92, "TUNTAS", 92, 27, 3, "Q05, Q14, Q22", "35m 12s", "Level 1: JUJUR", "2026-11-04 08:00", "103.119.65.10"]
    ];

    function validateNewSubmission(row, newEntry) {
      const inputName = String(newEntry.name || "").trim().toLowerCase();
      const inputAbsen = parseInt(newEntry.absen, 10);
      const inputIp = String(newEntry.ip || "").trim().toLowerCase();

      for (let i = 1; i < row.length; i++) {
        const rowAbsen = parseInt(row[i][0], 10);
        const rowName = String(row[i][1] || "").trim().toLowerCase();
        if (rowName === inputName && rowAbsen === inputAbsen) return { allowed: false, reason: "DUPLICATE_IDENTITY" };
        if (rowName === inputName) return { allowed: false, reason: "DUPLICATE_NAME" };
      }

      if (inputIp && !inputIp.includes("0.0.0.0")) {
        for (let i = 1; i < row.length; i++) {
          const rowIp = String(row[i][12] || "").trim().toLowerCase();
          const rowName = String(row[i][1] || "").trim().toLowerCase();
          const rowAbsen = parseInt(row[i][0], 10);
          if (rowIp === inputIp && rowName === inputName && rowAbsen === inputAbsen) {
            return { allowed: false, reason: "DUPLICATE_DEVICE_IDENTITY" };
          }
        }
      }
      return { allowed: true };
    }

    const resDupName = validateNewSubmission(existingSheetData, { name: "FARREL FAUZAN", absen: 7, ip: "103.119.65.99" });
    assert("Duplikasi nama siswa ditolak", resDupName.allowed === false && resDupName.reason === "DUPLICATE_NAME");

    const resDupIdentity = validateNewSubmission(existingSheetData, { name: "Farrel Fauzan", absen: 1, ip: "103.119.65.99" });
    assert("Identitas sama (nama+absen) ditolak", resDupIdentity.allowed === false);

    const resSharedIp = validateNewSubmission(existingSheetData, { name: "Siti Rahma", absen: 2, ip: "103.119.65.10" });
    assert("Siswa berbeda dengan IP sama (NAT sekolah) DIIZINKAN masuk", resSharedIp.allowed === true);

    const resValid = validateNewSubmission(existingSheetData, { name: "Aisyah Putri", absen: 3, ip: "103.119.65.55" });
    assert("Siswa baru yang belum terdaftar diizinkan", resValid.allowed === true);
  }

  // --------------------------------------------------------------------------
  // TEST 6: KLASEMEN (PERINGKAT, SERI, & TABEL LENGKAP)
  // --------------------------------------------------------------------------
  console.log("\n6. UJI INTEGRITAS KLASEMEN & TOP 10 HALL OF FAME:");
  {
    const mockStudents = [];
    for (let i = 1; i <= 20; i++) {
      mockStudents.push({
        name: `Siswa Prestasi ${i}`,
        className: `XII ${['A', 'B', 'C'][i % 3]}`,
        absen: i,
        academicGrade: nilaiOf(Math.max(0, 30 - i)),
        correctCount: Math.max(0, 30 - i),
        durationSec: 1500 + i * 60,
        totalScore: nilaiOf(Math.max(0, 30 - i)),
        tabSwitches: i % 4,
        ip: `103.119.65.${i}`
      });
    }

    State.leaderboardRecords = mockStudents;
    LeaderboardModule.renderFullTable();

    const top10Html = elements["lb-top10-container"].innerHTML;
    const fullTableRows = (elements["lb-table-body"].innerHTML.match(/<tr/g) || []).length;

    assert("Tabel lengkap merender ke-20 siswa tanpa batas 10", fullTableRows === 20, `Rows: ${fullTableRows}`);
    assert("Top 10 Hall of Fame memiliki lencana Juara 1", top10Html.includes("🥇 #1"));
    assert("Top 10 Hall of Fame memiliki lencana Juara 2", top10Html.includes("🥈 #2"));
    assert("Top 10 Hall of Fame memiliki lencana Juara 3", top10Html.includes("🥉 #3"));
    assert("Top 10 Hall of Fame memiliki lencana #10", top10Html.includes("#10"));
    assert("Top 10 Hall of Fame TIDAK merender lencana #11 ke atas", !top10Html.includes("#11"));

    // Seri nilai: peringkat sama, durasi tidak memengaruhi urutan
    State.leaderboardRecords = [
      { name: "Budi", className: "XII B", absen: 2, totalScore: 80, academicGrade: 80, durationSec: 900 },
      { name: "Andi", className: "XII A", absen: 1, totalScore: 80, academicGrade: 80, durationSec: 2400 },
      { name: "Cici", className: "XII C", absen: 3, totalScore: 90, academicGrade: 90, durationSec: 1500 }
    ];
    const sorted = LeaderboardModule.getSortedRecords("ALL");
    const ranks = LeaderboardModule.getRanks(sorted);
    assert("Klasemen: nilai tertinggi di peringkat 1", sorted[0].name === "Cici" && ranks[0] === 1, `Urutan: ${sorted.map(r => r.name).join(',')}`);
    assert("Klasemen seri nilai diurutkan nama (Andi sebelum Budi meski durasi lebih lama)", sorted[1].name === "Andi" && sorted[2].name === "Budi", `Urutan: ${sorted.map(r => r.name).join(',')}`);
    assert("Klasemen seri nilai mendapat peringkat sama (1,2,2)", JSON.stringify(ranks) === JSON.stringify([1, 2, 2]), `Ranks: ${ranks.join(',')}`);
  }

  // --------------------------------------------------------------------------
  // TEST 7: XSS & SANITASI INPUT SISWA
  // --------------------------------------------------------------------------
  console.log("\n7. UJI SANITASI XSS & INPUT LIAR:");
  {
    const xssName = '<script>alert("hack")</script>';
    const escaped = Utils.escapeHtml(xssName);
    assert("Script tag ter-escape dengan aman", !escaped.includes("<script>") && escaped.includes("&lt;script&gt;"));

    const quoteName = 'Siswa "Bintang" \'Juara\' & <Hebat>';
    const escapedQuote = Utils.escapeHtml(quoteName);
    assert("Quotes dan ampersand ter-escape dengan aman", escapedQuote.includes("&quot;") && escapedQuote.includes("&amp;") && escapedQuote.includes("&lt;"));
  }

  // --------------------------------------------------------------------------
  // TEST 8: OBFUSKASI KUNCI JAWABAN PADA SESI AKTIF (DEVTOOLS RESISTANCE)
  // --------------------------------------------------------------------------
  console.log("\n8. UJI OBFUSKASI KUNCI JAWABAN SESI AKTIF:");
  {
    const shuffled = ExamModule._buildShuffledQuestions();
    assert("30 butir soal diacak", shuffled.length === CONFIG.TOTAL_QUESTIONS);

    const KUNCI = ['correctIndex', 'correctSet', 'correctBools', 'correctPairs', 'explanation'];
    const hasDirectKey = shuffled.some(q => KUNCI.some(k => q[k] !== undefined));
    assert("Kunci jawaban & pembahasan disembunyikan dari objek soal sesi aktif", !hasDirectKey);

    const hasVerificationToken = shuffled.every(q => typeof q._v === 'string' && q._v.length > 0);
    assert("Setiap soal memiliki token verifikasi terenkode (_v)", hasVerificationToken);

    // Format token sekarang: base64("<id>:<json kunci>:0")
    const allDecodable = shuffled.every(q => {
      const parts = Buffer.from(q._v, 'base64').toString().split(':');
      if (parts.length !== 3 || parts[0] !== q.id || parts[2] !== '0') return false;
      try { JSON.parse(parts[1]); } catch (e) { return false; }
      return true;
    });
    assert("Token verifikasi semua tipe dapat didekode dengan benar saat submit", allDecodable);
  }

  // --------------------------------------------------------------------------
  // TEST 9: SKOR SESI LEWAT ExamModule.finalizeSubmit (NILAI = TOTAL SKOR)
  // --------------------------------------------------------------------------
  console.log("\n9. UJI SKOR SESI (finalizeSubmit: totalScore = nilai, maks 100):");
  {
    let captured = null;
    global.SpreadsheetService = { pushRecord: async (r) => { captured = r; } };
    ExamModule.checkAndEnforceIpLockUI = () => {};
    ExamModule.openReviewScreen = () => {};
    ExamModule._releaseLockdown = () => {};

    const kasus = [
      ["Semua benar", N],
      ["23 benar (TUNTAS)", 23],
      ["22 benar (REMEDIAL)", 22],
      ["Semua kosong", 0]
    ];
    for (const [label, benar] of kasus) {
      captured = null;
      const questions = ExamModule._buildShuffledQuestions();
      const keyed = questions.map(q => ExamModule._withKey(q));
      State.activeSession = {
        name: "Uji Skor", className: "XII A", absen: 1, ip: "",
        startTimeMs: Date.now(), remainingSeconds: 2700, timerInterval: null,
        questions, currentIndex: 0,
        selectedAnswers: benar === 0 ? {} : jawabanSesi(keyed, benar),
        doubtFlags: {}, tabSwitches: 0, lockdown: 'fullscreen', autoSubmitReason: null
      };
      ExamModule._isSubmitting = false;
      await ExamModule.finalizeSubmit();
      const ok = captured
        && captured.correctCount === benar
        && captured.academicGrade === nilaiOf(benar)
        && captured.totalScore === captured.academicGrade
        && captured.totalScore >= 0 && captured.totalScore <= 100
        && !('speedBonus' in captured) && !('baseScore' in captured);
      assert(`${label}: nilai = ${nilaiOf(benar)} dan totalScore = nilai`, !!ok,
        captured ? `benar=${captured.correctCount} nilai=${captured.academicGrade} total=${captured.totalScore}` : 'tidak ada record');
    }
  }

  // --------------------------------------------------------------------------
  // TEST 10: KUNCI IDENTITAS (NAMA+KELAS+ABSEN), BUKAN IP
  // --------------------------------------------------------------------------
  console.log("\n10. UJI KUNCI IDENTITAS (IP BERSAMA TIDAK SALING MENGUNCI):");
  {
    State.leaderboardRecords = [
      { id: "r1", name: "Budi Santoso", className: "XII A", absen: 5, ip: "103.119.65.1", totalScore: 80, academicGrade: 80 }
    ];
    assert("Nama beda + IP sama + absen sama: TIDAK terkunci", State.findRecordByIdentity("Siti Aminah", "XII A", 5) === null);
    assert("Nama sama + kelas beda: TIDAK terkunci", State.findRecordByIdentity("Budi Santoso", "XII B", 5) === null);
    assert("Nama sama + absen beda: TIDAK terkunci", State.findRecordByIdentity("Budi Santoso", "XII A", 6) === null);
    assert("Identitas sama (kapitalisasi & spasi beda): terkunci", State.findRecordByIdentity("  budi SANTOSO ", "xii a", "5") !== null);
    assert("Spasi ganda di nama dinormalisasi sama dengan spasi tunggal", State.identityKeyFor("Budi  Santoso", "XII A", 5) === State.identityKeyFor(" budi santoso ", "xii a", "5"));
  }

  // --------------------------------------------------------------------------
  // TEST 11: BATAS PELANGGARAN -> KUMPUL OTOMATIS SEKALI
  // --------------------------------------------------------------------------
  console.log("\n11. UJI BATAS PELANGGARAN (5 = KUMPUL OTOMATIS SEKALI):");
  {
    let autoCalls = 0;
    ExamModule.finalizeSubmit = async () => { autoCalls++; };
    State.activeSession = {
      name: "Uji Pelanggaran", className: "XII A", absen: 2, ip: "",
      startTimeMs: Date.now(), remainingSeconds: 2700, timerInterval: null,
      questions: [], currentIndex: 0, selectedAnswers: {}, doubtFlags: {},
      tabSwitches: 0, lockdown: 'fullscreen', autoSubmitReason: null
    };
    ExamModule._isSubmitting = false;
    ExamModule._autoSubmitting = false;

    for (let i = 0; i < 4; i++) ExamModule._recordViolation();
    assert("4 pelanggaran: belum dikumpulkan otomatis", autoCalls === 0 && State.activeSession.tabSwitches === 4, `calls=${autoCalls}`);

    ExamModule._recordViolation();
    assert("Pelanggaran ke-5: kumpul otomatis tepat 1 kali", autoCalls === 1, `calls=${autoCalls}`);
    assert("Pelanggaran ke-5: autoSubmitReason = batas-pelanggaran", State.activeSession.autoSubmitReason === 'batas-pelanggaran', `reason=${State.activeSession.autoSubmitReason}`);

    ExamModule._recordViolation();
    assert("Pelanggaran setelah batas tidak memicu kumpul kedua", autoCalls === 1, `calls=${autoCalls}`);
  }

  // --------------------------------------------------------------------------
  // TEST 12: SIMULASI SISWA (PENILAIAN LEWAT ExamModule.scoreAnswers)
  // --------------------------------------------------------------------------
  console.log("\n12. UJI SIMULASI SISWA (NILAI KONSISTEN):");
  {
    function simulasiSiswa(pickBenar) {
      const keyed = ExamModule._buildShuffledQuestions().map(q => ExamModule._withKey(q));
      const jawaban = keyed.map((q, i) => (pickBenar[i] ? jawabanBenar(q) : jawabanSalah(q)));
      const { correctCount, perQuestionDetail } = ExamModule.scoreAnswers(keyed, jawaban);
      return { expected: pickBenar.filter(Boolean).length, correctCount, nilai: nilaiOf(correctCount), perQuestionDetail };
    }
    const acakBenar = (p) => Array.from({ length: N }, () => Math.random() < p);

    const semua = simulasiSiswa(Array(N).fill(true));
    assert("Semua benar: correctCount = 30 dan nilai = 100", semua.correctCount === N && semua.nilai === 100, `Got: ${semua.correctCount} / ${semua.nilai}`);

    const k23 = simulasiSiswa(Array.from({ length: N }, (_, i) => i < 23));
    const k22 = simulasiSiswa(Array.from({ length: N }, (_, i) => i < 22));
    assert("23 benar: nilai 76.7 (TUNTAS)", k23.correctCount === 23 && k23.nilai === 76.7 && k23.nilai >= CONFIG.ACADEMIC_KKM, `Got: ${k23.correctCount} / ${k23.nilai}`);
    assert("22 benar: nilai 73.3 (REMEDIAL)", k22.correctCount === 22 && k22.nilai === 73.3 && k22.nilai < CONFIG.ACADEMIC_KKM, `Got: ${k22.correctCount} / ${k22.nilai}`);

    const akurasi = [1, 0, 0.95, 0.9, 0.85, 0.8, 0.7, 0.6, 0.3, 0.5];
    const galat = [];
    akurasi.forEach((p, idx) => {
      const s = simulasiSiswa(acakBenar(p));
      const benarDetail = Object.values(s.perQuestionDetail).filter(d => d.isCorrect).length;
      if (s.correctCount !== s.expected) galat.push(`siswa ${idx + 1}: hitung ${s.correctCount} != kunci ${s.expected}`);
      if (benarDetail !== s.correctCount) galat.push(`siswa ${idx + 1}: detail ${benarDetail} != total ${s.correctCount}`);
      if (s.nilai !== nilaiOf(s.correctCount)) galat.push(`siswa ${idx + 1}: nilai tidak konsisten`);
      if (s.nilai < 0 || s.nilai > CONFIG.MAX_TOTAL_SCORE) galat.push(`siswa ${idx + 1}: nilai ${s.nilai} di luar 0..100`);
      if ((s.nilai >= CONFIG.ACADEMIC_KKM) !== (s.correctCount >= CONFIG.MIN_CORRECT_FOR_KKM)) galat.push(`siswa ${idx + 1}: status KKM tidak konsisten`);
    });
    assert("10 siswa simulasi: jumlah benar, nilai 0–100, dan status KKM konsisten", galat.length === 0, galat.join('; '));
  }

  // --------------------------------------------------------------------------
  // TEST 13: STATUS SERVER TIDAK MENJADI OVERRIDE PERMANEN (C1)
  // --------------------------------------------------------------------------
  console.log("\n13. UJI STATUS SERVER TIDAK MENJADI OVERRIDE PERMANEN:");
  {
    global.App = { applyExamConfigUI() {} };
    Utils.showToast = () => {};
    localStorage.setItem(CONFIG.STORAGE_KEYS.WEBHOOK, 'https://script.google.com/macros/s/UJI/exec');
    const setFetch = (payload) => { global.fetch = async () => ({ ok: true, json: async () => payload, text: async () => '' }); };
    State.leaderboardRecords = [];
    State.examConfig.overrideMode = 'auto';
    State.examConfig.overrideReviewMode = 'auto';

    setFetch({ status: 'active', examIsOpen: true, allowReview: true, rows: [] });
    await RealSpreadsheet.sync(false);
    assert("Status server dibuka: override lokal tetap 'auto' (bukan manual_open)", State.examConfig.overrideMode === 'auto', `Got: ${State.examConfig.overrideMode}`);
    assert("Status server dibuka: isOpen mengikuti server (true)", State.examConfig.isOpen === true);
    assert("Status server: allowReview mengikuti server (true)", State.examConfig.allowReview === true);

    setFetch({ status: 'active', examIsOpen: false, allowReview: false, rows: [] });
    await RealSpreadsheet.sync(false);
    assert("Status server ditutup: override lokal tetap 'auto' dan isOpen false", State.examConfig.overrideMode === 'auto' && State.examConfig.isOpen === false);

    const saved = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.EXAM_CONFIG) || '{}');
    assert("Status server tidak dipersist (EXAM_CONFIG tanpa examIsOpen/allowReview)", !('examIsOpen' in saved) && !('allowReview' in saved) && saved.overrideMode === 'auto', `Saved: ${JSON.stringify(saved)}`);

    State.examConfig.isOpen = true; // guru membuka manual
    setFetch({ status: 'active', examIsOpen: false, allowReview: false, rows: [] });
    await RealSpreadsheet.sync(false);
    assert("Sync tidak menimpa override manual guru", State.examConfig.overrideMode === 'manual_open' && State.examConfig.isOpen === true);

    State.examConfig.overrideMode = 'auto'; // "kembali ke jadwal otomatis"
    assert("Kembali ke auto: status server segar dipakai (isOpen false)", State.examConfig.isOpen === false);

    State.serverStatus.fetchedAt = Date.now() - (CONFIG.SERVER_STATUS_TTL_MS + 1000);
    assert("Status server kedaluwarsa setelah TTL 10 menit", State.freshServerStatus() === null);
    assert("Status kedaluwarsa: isOpen kembali ke jadwal lokal", State.examConfig.isOpen === Utils.isWithinExamSchedule());
    State.serverStatus = null;
    localStorage.removeItem(CONFIG.STORAGE_KEYS.WEBHOOK);
  }

  // --------------------------------------------------------------------------
  // TEST 14: GABUNG REKORD SERVER (C2) MEMPERTAHANKAN ANSWERSJSON & LOCKDOWN
  // --------------------------------------------------------------------------
  console.log("\n14. UJI GABUNG REKORD SERVER (JAWABAN & LOCKDOWN LOKAL DIPERTAHANKAN):");
  {
    localStorage.setItem(CONFIG.STORAGE_KEYS.WEBHOOK, 'https://script.google.com/macros/s/UJI/exec');
    global.fetch = async () => ({ ok: true, json: async () => ({
      status: 'active', examIsOpen: true, allowReview: false,
      rows: [[4, 'Rina Marlina', 'XII A', 66.7, 'REMEDIAL', 66.7, 20, 10, 'Q02, Q09', '16m 40s', 'Level 2: KECURANGAN RINGAN (1x Tab - Toleransi Ringan)', '2/12/2026, 10.00.00', '103.119.65.4']]
    }), text: async () => '' });
    State.leaderboardRecords = [{
      id: 'loc-4', name: 'Rina Marlina', className: 'XII A', absen: 4, ip: '103.119.65.4',
      timestamp: '2026-12-02T03:00:00.000Z', correctCount: 20, academicGrade: 66.7, totalScore: 66.7,
      durationSec: 1000, tabSwitches: 2, answersJson: '{"Q01":{"isCorrect":true}}',
      lockdown: 'fullscreen', autoSubmitReason: 'batas-pelanggaran'
    }];
    await RealSpreadsheet.sync(false);
    const merged = State.leaderboardRecords.find(r => r.absen === 4);
    assert("Gabung: answersJson lokal dipertahankan (server tidak punya)", !!merged && merged.answersJson === '{"Q01":{"isCorrect":true}}', merged && merged.answersJson);
    assert("Gabung: lockdown lokal dipertahankan", !!merged && merged.lockdown === 'fullscreen', merged && merged.lockdown);
    assert("Gabung: autoSubmitReason lokal dipertahankan", !!merged && merged.autoSubmitReason === 'batas-pelanggaran', merged && merged.autoSubmitReason);
    assert("Gabung: nilai dari server dipakai (benar 20 -> 66.7)", !!merged && merged.correctCount === 20 && merged.academicGrade === 66.7, merged && merged.academicGrade);
    State.leaderboardRecords = [];
    localStorage.removeItem(CONFIG.STORAGE_KEYS.WEBHOOK);
  }

  // --------------------------------------------------------------------------
  // TEST 15: REKONSILIASI BERDASARKAN IDENTITAS, BUKAN IP (C3)
  // --------------------------------------------------------------------------
  console.log("\n15. UJI REKONSILIASI IDENTITAS (IP SAMA TIDAK MENYELAMATKAN SISWA):");
  {
    localStorage.setItem(CONFIG.STORAGE_KEYS.WEBHOOK, 'https://script.google.com/macros/s/UJI/exec');
    global.fetch = async () => ({ ok: true, json: async () => ({
      status: 'active', examIsOpen: true, allowReview: false,
      rows: [[2, 'Budi Santoso', 'XII A', 60, 'REMEDIAL', 60, 18, 12, 'Q01', '20m 0s', 'Level 1: JUJUR (0x Tab - Integritas Purna)', '2/12/2026, 10.00.00', '103.119.65.9']]
    }), text: async () => '' });
    State.leaderboardRecords = [
      { id: 'loc-a', name: 'Ani Wijaya', className: 'XII A', absen: 1, ip: '103.119.65.9', correctCount: 25, academicGrade: 83.3, totalScore: 83.3, answersJson: '{}' },
      { id: 'loc-b', name: 'Budi Santoso', className: 'XII A', absen: 2, ip: '103.119.65.9', correctCount: 18, academicGrade: 60, totalScore: 60, answersJson: '{}' }
    ];
    await RealSpreadsheet.sync(false);
    const names = State.leaderboardRecords.map(r => r.name);
    assert("Ani (identitas tak ada di spreadsheet) dihapus walau IP sama", !names.includes('Ani Wijaya'), `Got: ${names.join(', ')}`);
    assert("Budi (identitas ada di spreadsheet) dipertahankan", names.includes('Budi Santoso'), `Got: ${names.join(', ')}`);
    State.leaderboardRecords = [];
    localStorage.removeItem(CONFIG.STORAGE_KEYS.WEBHOOK);
  }

  // --------------------------------------------------------------------------
  // TEST 16: PODIUM & EKSPOR MEMAKAI PERINGKAT SERI (1,1,3) (C4)
  // --------------------------------------------------------------------------
  console.log("\n16. UJI PODIUM & EKSPOR MEMAKAI PERINGKAT SERI:");
  {
    State.leaderboardRecords = [
      { id: 'p1', name: 'Cici Dewi', className: 'XII C', absen: 3, ip: '103.119.65.1', timestamp: '2026-12-02T03:00:00.000Z', correctCount: 30, academicGrade: 100, totalScore: 100, durationSec: 2000, tabSwitches: 0, answersJson: '{}' },
      { id: 'p2', name: 'Andi Pratama', className: 'XII A', absen: 1, ip: '103.119.65.2', timestamp: '2026-12-02T03:01:00.000Z', correctCount: 30, academicGrade: 100, totalScore: 100, durationSec: 2400, tabSwitches: 0, answersJson: '{}' },
      { id: 'p3', name: 'Budi Santoso', className: 'XII B', absen: 2, ip: '103.119.65.3', timestamp: '2026-12-02T03:02:00.000Z', correctCount: 24, academicGrade: 80, totalScore: 80, durationSec: 1500, tabSwitches: 0, answersJson: '{}' }
    ];
    const sortedSeri = LeaderboardModule.getSortedRecords("ALL");
    assert("Seri 100 di peringkat 1,1 dan peringkat 3 untuk nilai 80", JSON.stringify(LeaderboardModule.getRanks(sortedSeri)) === JSON.stringify([1, 1, 3]), `Ranks: ${LeaderboardModule.getRanks(sortedSeri).join(',')}`);

    LeaderboardModule.renderPodiumTop3(sortedSeri.slice(0, 3));
    const podiumHtml = elements['lb-podium-container'].innerHTML;
    assert("Podium: perunggu (peringkat 3) = Budi Santoso, bukan indeks ke-3 yang keliru", podiumHtml.includes('Budi Santoso') && podiumHtml.includes('JUARA 3'));
    assert("Podium: dua juara 1 seri (Andi Pratama & Cici Dewi) sama-sama tampil dengan label JUARA 1 UTAMA", podiumHtml.includes('Andi Pratama') && podiumHtml.includes('Cici Dewi') && (podiumHtml.split('JUARA 1 UTAMA').length - 1) === 2, `Kartu JUARA 1: ${podiumHtml.split('JUARA 1 UTAMA').length - 1}`);
    assert("Podium: ketiga slot terisi record (urutan tersortir), tidak ada slot Juara 2 kosong", !podiumHtml.includes('Slot Juara 2 Terbuka') && !podiumHtml.includes('Slot Juara 1 Terbuka'));

    // Ekspor Excel (SheetJS dipalsukan): kolom Peringkat tab "Semua Siswa" dan tab kelas
    let lastWb = null;
    global.XLSX = {
      utils: {
        book_new: () => (lastWb = { sheets: [] }),
        aoa_to_sheet: (rows) => rows,
        book_append_sheet: (wb, ws, name) => wb.sheets.push({ name, rows: ws })
      },
      writeFile: () => {}
    };
    await TeacherExcelExport.exportToExcel();
    const semua = lastWb && lastWb.sheets.find(x => x.name === 'Semua Siswa');
    const rankXlsx = semua ? semua.rows.slice(4).map(r => r[0]) : [];
    assert("Ekspor Excel: kolom Peringkat seri = 1,1,3", JSON.stringify(rankXlsx) === JSON.stringify([1, 1, 3]), `Got: ${rankXlsx.join(',')}`);

    // Ekspor CSV: kolom pertama baris klasemen umum
    let csvText = '';
    global.Blob = class { constructor(parts) { csvText = parts[0]; } };
    global.URL.createObjectURL = () => 'blob:uji';
    global.URL.revokeObjectURL = () => {};
    document.body = { appendChild() {}, removeChild() {} };
    document.createElement = () => ({ setAttribute() {}, click() {} });
    TeacherAdminModule.exportCsv();
    const lines = csvText.split('\r\n');
    const idxUmum = lines.findIndex(l => l.includes('SEMUA KELAS / KLASEMEN UMUM'));
    const rankCsv = lines.slice(idxUmum + 2, idxUmum + 5).map(l => l.match(/^"([^"]*)"/)[1]);
    assert("Ekspor CSV: kolom Peringkat seri = 1,1,3", JSON.stringify(rankCsv) === JSON.stringify(['1', '1', '3']), `Got: ${rankCsv.join(',')}`);
    State.leaderboardRecords = [];
  }

  console.log("\n=======================================================");
  const passCount = results.filter(r => r.status === "PASS").length;
  const failCount = results.filter(r => r.status === "FAIL").length;
  console.log(`🏁 HASIL SIMULASI: ${passCount} LULUS, ${failCount} GAGAL`);
  console.log("=======================================================\n");

  process.exit(failCount > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Uji gagal dengan error:", err);
  process.exit(1);
});
