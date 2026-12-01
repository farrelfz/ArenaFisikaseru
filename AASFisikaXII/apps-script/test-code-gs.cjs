// Uji logika backend Apps Script AAS Fisika XII tanpa Google.
// Meniru SpreadsheetApp/PropertiesService/LockService/ContentService secukupnya
// untuk memverifikasi sintaks, konstanta, bank soal (30 butir + kunci rekap PAS),
// jadwal Rabu (+ EXAM_DATE), validasi & penghitungan ulang nilai, keamanan
// (token admin, netralisasi rumus), dan kesamaan kunci identitas dengan js/state.js.
// Kunci dibandingkan dengan js/data/questions.js hanya bila berkas itu sudah memakai skema baru (field `type`).
//
// Jalankan dari root proyek:  node apps-script/test-code-gs.cjs

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const CODE_PATH = path.join(__dirname, 'Code.gs');
const QUESTIONS_PATH = path.join(__dirname, '..', 'js', 'data', 'questions.js');
const DIAGRAMS_PATH = path.join(__dirname, '..', 'js', 'data', 'diagrams.js');
const SHEET_NAME = 'Pertanyaan & Kunci Jawaban';

// Tabel rekap kunci PAS (naskah, Lampiran A). Format: [nomor, tipe, kunci].
const REKAP = [
  [1, 'PG', 'B'], [2, 'PGK', 'Pernyataan 2, 3, 4'], [3, 'B-S', 'B – S – B'],
  [4, 'PG', 'B'], [5, 'PGK', 'Pernyataan 1, 3, 4'], [6, 'MJ', '1→C, 2→D, 3→A'],
  [7, 'PG', 'C'], [8, 'B-S', 'B – S – B'], [9, 'PG', 'C'],
  [10, 'PGK', 'Pernyataan 1, 3, 4'], [11, 'MJ', '1→C, 2→A, 3→D'], [12, 'PG', 'D'],
  [13, 'B-S', 'B – B – S'], [14, 'PG', 'C'], [15, 'PGK', 'Pernyataan 1, 2, 3'],
  [16, 'PG', 'B'], [17, 'B-S', 'B – S – B'], [18, 'PG', 'C'],
  [19, 'MJ', '1→C, 2→E, 3→A, 4→B'], [20, 'PG', 'A'], [21, 'PG', 'B'],
  [22, 'PGK', 'Pernyataan 1, 3, 4'], [23, 'PG', 'D'], [24, 'PGK', 'Pernyataan 1, 2, 3'],
  [25, 'B-S', 'B – B – S'], [26, 'MJ', '1→C, 2→A, 3→D'], [27, 'B-S', 'B – B – S'],
  [28, 'PG', 'B'], [29, 'PGK', 'Pernyataan 1, 2, 3'], [30, 'PG', 'C']
];

let pass = 0;
const failures = [];
function check(name, condition, detail) {
  if (condition) {
    pass += 1;
    return;
  }
  failures.push(`${name}${detail === undefined ? '' : ' :: ' + JSON.stringify(detail)}`);
}

// ---------------------------------------------------------------------------
// Stub Apps Script
// ---------------------------------------------------------------------------
function makeRange(sheet, row, col) {
  const range = {
    setFontWeight() { return range; },
    setBackground() { return range; },
    setFontColor() { return range; },
    setFontFamily() { return range; },
    setFontSize() { return range; },
    setVerticalAlignment() { return range; },
    setHorizontalAlignment() { return range; },
    setNumberFormat() { return range; },
    setWrap() { return range; },
    sort(spec) { sheet.sort(spec); return range; },
    setValues(values) {
      values.forEach((line, r) => {
        const target = row - 1 + r;
        if (!sheet.data[target]) sheet.data[target] = [];
        line.forEach((value, c) => { sheet.data[target][col - 1 + c] = value; });
      });
      return range;
    }
  };
  return range;
}

class Sheet {
  constructor(name) { this.name = name; this.data = []; }
  getName() { return this.name; }
  appendRow(values) { this.data.push(values.slice()); }
  clear() { this.data = []; }
  getLastRow() { return this.data.length; }
  getDataRange() {
    const sheet = this;
    return { getValues: () => sheet.data.map((row) => row.slice()) };
  }
  getRange(row, col) { return makeRange(this, row, col); }
  deleteRows() {}
  sort(spec) {
    const index = (spec.column || 1) - 1;
    const body = this.data.slice(1).sort((a, b) => {
      const x = Number(a[index]);
      const y = Number(b[index]);
      return isNaN(x) || isNaN(y) ? 0 : x - y;
    });
    this.data = [this.data[0]].concat(body);
  }
  setRowHeight() {}
  setFrozenRows() {}
  setColumnWidth() {}
  autoResizeColumn() {}
}

class Spreadsheet {
  constructor(name) { this.name = name; this.sheets = []; }
  getName() { return this.name; }
  getSheets() { return this.sheets; }
  getSheetByName(name) { return this.sheets.find((sheet) => sheet.getName() === name) || null; }
  insertSheet(name) {
    const sheet = new Sheet(name);
    this.sheets.push(sheet);
    return sheet;
  }
}

function buildSandbox(ss, openedIds) {
  const properties = new Map();
  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss,
      openById: (id) => { openedIds.push(id); return ss; },
      getUi: () => ({ alert() {}, createMenu() { return { addItem() { return this; }, addSeparator() { return this; }, addToUi() {} }; } })
    },
    PropertiesService: {
      getScriptProperties: () => ({
        setProperty: (key, value) => properties.set(key, String(value)),
        getProperty: (key) => (properties.has(key) ? properties.get(key) : null)
      })
    },
    LockService: {
      getScriptLock: () => ({ tryLock: () => true, releaseLock() {} })
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text) => ({
        setMimeType() { return this; },
        getContent() { return text; }
      })
    },
    Utilities: {
      // Hanya pola yang dipakai Code.gs: "u,HH,mm" (u = 1 Senin … 7 Minggu) dan "yyyy-MM-dd", zona waktu yang diminta
      formatDate: (date, tz, fmt) => {
        const part = (opts) => {
          const p = {};
          new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', ...opts })
            .formatToParts(date).forEach((x) => { p[x.type] = x.value; });
          return p;
        };
        if (fmt === 'u,HH,mm') {
          const p = part({ weekday: 'short', hour: '2-digit', minute: '2-digit' });
          const u = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[p.weekday];
          return [u, p.hour, p.minute].join(',');
        }
        if (fmt === 'yyyy-MM-dd') {
          const p = part({ year: 'numeric', month: '2-digit', day: '2-digit' });
          return `${p.year}-${p.month}-${p.day}`;
        }
        throw new Error('format tidak didukung: ' + fmt);
      }
    }
  };
  vm.createContext(sandbox);
  // Date tiruan di dalam konteks: new Date() dan Date.now() mengikuti FAKE_MS
  vm.runInContext(
    'globalThis.__RealDate = Date; globalThis.FAKE_MS = Date.now();' +
    'globalThis.Date = class extends __RealDate { constructor(...a) { if (a.length === 0) super(globalThis.FAKE_MS); else super(...a); } static now() { return globalThis.FAKE_MS; } };',
    sandbox
  );
  return sandbox;
}

// Atur waktu tiruan (ISO dengan offset, mis. "2026-12-02T06:30:00+07:00") di konteks Code.gs
function setNow(sandboxRef, iso) {
  sandboxRef.FAKE_MS = Date.parse(iso);
}

// ---------------------------------------------------------------------------
// 1. Sintaks & konstanta
// ---------------------------------------------------------------------------
const source = fs.readFileSync(CODE_PATH, 'utf8');
let syntaxOk = true;
try {
  new vm.Script(source, { filename: 'Code.gs' });
} catch (err) {
  syntaxOk = false;
  failures.push('sintaks Code.gs :: ' + err.message);
}
check('sintaks Code.gs valid', syntaxOk);

const lowered = source.toLowerCase();
check('tidak ada "HydroArena"', !lowered.includes('hydroarena'));
check('tidak ada "Fluida"', !lowered.includes('fluida'));
check('tidak ada "XI A" (kelas lama)', !source.includes('XI A'));
check('tidak ada "25 Soal"', !source.includes('25 Soal'));
check('Lapis 2 (nama sama absen beda ditolak) sudah dihapus', !/LAPIS 2/.test(source));

const ss = new Spreadsheet('Spreadsheet Uji AAS Fisika XII');
const openedIds = [];
const gas = buildSandbox(ss, openedIds);
if (syntaxOk) vm.runInContext(source, gas, { filename: 'Code.gs' });

const constOf = (name) => (syntaxOk ? vm.runInContext(name, gas) : undefined);
const setProp = (key, value) => vm.runInContext(
  `PropertiesService.getScriptProperties().setProperty(${JSON.stringify(key)}, ${JSON.stringify(value)})`, gas);
check('TOTAL_QUESTIONS === 30', constOf('TOTAL_QUESTIONS') === 30, constOf('TOTAL_QUESTIONS'));
check('KKM === 75', constOf('KKM') === 75, constOf('KKM'));
check('SPREADSHEET_ID kosong (container-bound)', constOf('SPREADSHEET_ID') === '', constOf('SPREADSHEET_ID'));
check('DEFAULT_CLASS === "XII A"', constOf('DEFAULT_CLASS') === 'XII A', constOf('DEFAULT_CLASS'));
check('CLASSES = [XII A, XII B, XII C]',
  JSON.stringify(constOf('CLASSES')) === JSON.stringify(['XII A', 'XII B', 'XII C']), constOf('CLASSES'));
check('EXAM_DATE default kosong (belum ditetapkan)', constOf('EXAM_DATE') === '', constOf('EXAM_DATE'));
check('tidak ada "bonus" di Code.gs (skor murni 0–100)', !lowered.includes('bonus'));
check('tidak ada "Jumat" di Code.gs (jadwal hanya Rabu)', !source.includes('Jumat'));
check('tidak ada "XII D"/"XII E"/"XII F" di Code.gs', !/XII [D-F]/.test(source));
check('getSpreadsheet_ memakai getActiveSpreadsheet saat ID kosong',
  syntaxOk && vm.runInContext('getSpreadsheet_()', gas) === ss && openedIds.length === 0);
check('openById(SPREADSHEET_ID) hanya di helper getSpreadsheet_',
  source.split('openById(SPREADSHEET_ID)').length - 1 === 1);
check('ada helper getSpreadsheet_', /function getSpreadsheet_\(\)\s*\{\s*return SPREADSHEET_ID \?/.test(source));
check('menu "Atur Token Admin" terdaftar', /"🔑 Atur Token Admin", "manualSetAdminToken"/.test(source));

// ---------------------------------------------------------------------------
// 2. Bank soal: 30 entri, tipe & kunci sama dengan tabel rekap
// ---------------------------------------------------------------------------
if (syntaxOk) vm.runInContext('ensureQuestionBankSheet(getSpreadsheet_())', gas);
const bank = ss.getSheetByName(SHEET_NAME);
const bankRows = bank ? bank.data.slice(1) : [];
check('sheet bank dibuat', !!bank);
check('bank berisi 30 entri', bankRows.length === 30, bankRows.length);
check('header memuat kolom Tipe & Kunci Jawaban',
  !!bank && bank.data[0].includes('Tipe') && bank.data[0].includes('Kunci Jawaban'), bank && bank.data[0]);

const kodeList = bankRows.map((row) => row[1]);
const expectedKode = Array.from({ length: 30 }, (_, i) => 'Q' + String(i + 1).padStart(2, '0'));
check('kode Q01..Q30 berurutan', JSON.stringify(kodeList) === JSON.stringify(expectedKode), kodeList);

const rekapMismatch = [];
REKAP.forEach(([no, tipe, kunci]) => {
  const row = bankRows[no - 1];
  if (!row || row[2] !== tipe || row[5] !== kunci) {
    rekapMismatch.push({ no, bank: row && [row[2], row[5]], rekap: [tipe, kunci] });
  }
});
check('tipe & kunci bank = tabel rekap (30 butir)', rekapMismatch.length === 0, rekapMismatch);

// Jika questions.js sudah berskema baru (ada field `type`), cocokkan juga.
const questionsSrc = fs.readFileSync(QUESTIONS_PATH, 'utf8');
if (/\btype\s*:/.test(questionsSrc)) {
  const qSandbox = { module: { exports: {} } };
  vm.createContext(qSandbox);
  // questions.js memakai SVG_FLUX_GRAPH dari diagrams.js: muat dulu di konteks yang sama.
  if (fs.existsSync(DIAGRAMS_PATH)) {
    vm.runInContext(fs.readFileSync(DIAGRAMS_PATH, 'utf8'), qSandbox, { filename: 'diagrams.js' });
  }
  vm.runInContext(questionsSrc, qSandbox, { filename: 'questions.js' });
  const master = qSandbox.module.exports.MASTER_QUESTIONS || vm.runInContext('MASTER_QUESTIONS', qSandbox);
  const LETTERS = 'ABCDE';
  const keyOf = (q) => {
    if (q.type === 'pg') return LETTERS[q.correctIndex];
    if (q.type === 'pgk') return 'Pernyataan ' + [...q.correctSet].map((i) => i + 1).sort((a, b) => a - b).join(', ');
    if (q.type === 'bs') return q.correctBools.map((v) => (v ? 'B' : 'S')).join(' – ');
    if (q.type === 'mj') return q.correctPairs.map((idx, i) => `${i + 1}→${LETTERS[idx]}`).join(', ');
    return null;
  };
  const typeOf = { pg: 'PG', pgk: 'PGK', bs: 'B-S', mj: 'MJ' };
  const mismatch = [];
  master.forEach((q, i) => {
    const expectKey = keyOf(q);
    const [no, tipe, kunci] = REKAP[i];
    if (typeOf[q.type] !== tipe || expectKey !== kunci) mismatch.push({ id: q.id, questions: [q.type, expectKey], rekap: [tipe, kunci] });
    if (q.id !== 'Q' + String(no).padStart(2, '0')) mismatch.push({ id: q.id, urutan: no });
  });
  check('kunci questions.js cocok dengan tabel rekap', mismatch.length === 0 && master.length === 30, mismatch);
  console.log(`info: questions.js berskema baru, ${master.length} soal dibandingkan.`);
} else {
  console.log('info: questions.js belum berskema baru (tanpa field `type`); pencocokan hanya terhadap tabel rekap.');
}

// ---------------------------------------------------------------------------
// 2b. Jadwal: ujian hanya Rabu 06:30–16:00 WIB; pembahasan TERKUNCI bila EXAM_DATE kosong
// ---------------------------------------------------------------------------
if (syntaxOk) {
  setProp('EXAM_DATE', '');
  const schedCases = [
    ['2026-12-01T08:00:00+07:00', false, 'Selasa 08:00 tutup'],
    ['2026-12-02T06:29:00+07:00', false, 'Rabu 06:29 tutup'],
    ['2026-12-02T06:30:00+07:00', true, 'Rabu 06:30 buka'],
    ['2026-12-02T15:59:00+07:00', true, 'Rabu 15:59 buka'],
    ['2026-12-02T16:00:00+07:00', false, 'Rabu 16:00 tutup'],
    ['2026-12-03T10:00:00+07:00', false, 'Kamis 10:00 tutup']
  ];
  schedCases.forEach(([iso, expected, label]) => {
    setNow(gas, iso);
    const got = vm.runInContext('isWithinExamSchedule()', gas);
    check('jadwal ujian (EXAM_DATE kosong): ' + label, got === expected, { iso, got });
  });

  // EXAM_DATE kosong: pembahasan selalu terkunci (hanya dibuka manual guru)
  const reviewKosong = [
    ['2026-12-02T16:00:00+07:00', 'Rabu 16:00'],
    ['2026-12-03T09:00:00+07:00', 'Kamis 09:00'],
    ['2026-12-06T23:59:00+07:00', 'Minggu 23:59'],
    ['2026-12-09T16:00:00+07:00', 'Rabu 9 Des 16:00']
  ];
  reviewKosong.forEach(([iso, label]) => {
    const got = vm.runInContext('isReviewWindow(new Date(' + JSON.stringify(iso) + '))', gas);
    check('pembahasan (EXAM_DATE kosong) terkunci: ' + label, got === false, { iso, got });
  });
  check('pembahasan tanpa argumen = terkunci saat EXAM_DATE kosong',
    (setNow(gas, '2026-12-09T17:00:00+07:00'), vm.runInContext('isReviewWindow()', gas)) === false);

  // EXAM_DATE = 2026-12-09 (Rabu): ujian hanya tanggal itu; pembahasan mulai 16:00 tanggal itu dan seterusnya
  setProp('EXAM_DATE', '2026-12-09');
  const examCases = [
    ['2026-12-02T10:00:00+07:00', false, 'Rabu 2 Des (bukan EXAM_DATE) tutup'],
    ['2026-12-09T06:29:00+07:00', false, 'EXAM_DATE 06:29 tutup'],
    ['2026-12-09T06:30:00+07:00', true, 'EXAM_DATE 06:30 buka'],
    ['2026-12-09T15:59:00+07:00', true, 'EXAM_DATE 15:59 buka'],
    ['2026-12-09T16:00:00+07:00', false, 'EXAM_DATE 16:00 tutup'],
    ['2026-12-16T10:00:00+07:00', false, 'Rabu 16 Des (bukan EXAM_DATE) tutup']
  ];
  examCases.forEach(([iso, expected, label]) => {
    setNow(gas, iso);
    const got = vm.runInContext('isWithinExamSchedule()', gas);
    check('jadwal ujian (EXAM_DATE=2026-12-09): ' + label, got === expected, { iso, got });
  });
  const reviewCases = [
    ['2026-12-03T16:00:00+07:00', false, 'Kamis 3 Des (sebelum EXAM_DATE) terkunci'],
    ['2026-12-09T15:59:00+07:00', false, 'EXAM_DATE 15:59 terkunci'],
    ['2026-12-09T16:00:00+07:00', true, 'EXAM_DATE 16:00 terbuka'],
    ['2026-12-10T09:00:00+07:00', true, 'Kamis 10 Des 09:00 terbuka'],
    ['2026-12-16T09:00:00+07:00', true, 'Rabu 16 Des 09:00 terbuka (seterusnya)']
  ];
  reviewCases.forEach(([iso, expected, label]) => {
    const got = vm.runInContext('isReviewWindow(new Date(' + JSON.stringify(iso) + '))', gas);
    check('pembahasan (EXAM_DATE=2026-12-09): ' + label, got === expected, { iso, got });
  });
  setProp('EXAM_DATE', '');
}

// ---------------------------------------------------------------------------
// 2c. Kunci identitas Code.gs = State.identityKeyFor di js/state.js
// ---------------------------------------------------------------------------
if (syntaxOk) {
  const { CONFIG } = require('../js/config.js');
  global.CONFIG = CONFIG;
  const { State } = require('../js/state.js');
  const samples = [
    ['  Budi   SANTOSO ', 'xii a', ' 05'],
    ['Siti Aminah', 'XII B', 12],
    ['', '', 'x']
  ];
  samples.forEach(([n, c, a]) => {
    const js = State.identityKeyFor(n, c, a);
    const gs = vm.runInContext(`identityKey_(${JSON.stringify(n)}, ${JSON.stringify(c)}, ${JSON.stringify(a)})`, gas);
    check('identitas JS = Code.gs untuk ' + JSON.stringify([n, c, a]), js === gs, { js, gs });
  });
  check('identitas: spasi ganda & kapitalisasi dinormalisasi sama',
    State.identityKeyFor('Budi  Santoso', 'XII A', 5) === State.identityKeyFor(' budi santoso ', 'xii a', '5'));
}

// ---------------------------------------------------------------------------
// 2d. Sinkron Code.gs ke <pre id="apps-script-code"> di index.html
// ---------------------------------------------------------------------------
{
  const htmlSrc = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const m = htmlSrc.match(/<pre id="apps-script-code"[^>]*>([\s\S]*?)<\/pre>/);
  const unescaped = m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : null;
  check('index.html memuat <pre id="apps-script-code">', !!m);
  check('isi <pre> index.html (unescape) identik dengan Code.gs', unescaped === source, unescaped === null ? 'tanpa pre' : { panjangPre: unescaped.length, panjangGs: source.length });
}

// ---------------------------------------------------------------------------
// 3. Jalur doPost (jadwal, validasi, nilai ulang, netralisasi, identitas)
// ---------------------------------------------------------------------------
const post = (payload) => JSON.parse(
  vm.runInContext('doPost', gas)({ postData: { contents: JSON.stringify(payload) } }).getContent()
);
const getReq = (parameter) => JSON.parse(
  vm.runInContext('doGet', gas)({ parameter }).getContent()
);
if (syntaxOk) {
  // Waktu uji: Rabu 2 Desember 2026 10:00 WIB (di dalam jadwal ujian)
  setNow(gas, '2026-12-02T10:00:00+07:00');
  const base = {
    name: 'Siswa Uji',
    className: 'XII A',
    absen: 1,
    correctCount: 30,
    academicGrade: 100,
    durationSec: 1200,
    totalScore: 100000,
    tabSwitches: 0,
    ip: '192.168.78.11',
    answersJson: {}
  };
  // Validasi asli (className wajib) dipertahankan: kelas kosong harus ditolak.
  const kosong = post({ ...base, className: '' });
  check('kelas kosong ditolak (validasi wajib)', kosong.status === 'error', kosong);
  const res = post({ ...base, className: 'XII A' });
  check('kelas XII A -> sheet "XII A"', res.status === 'ok' && res.sheet === 'XII A', res);
  const classSheet = ss.getSheetByName('XII A');
  check('semua benar: nilai 100 & TUNTAS', classSheet && classSheet.data[1][3] === 100 && classSheet.data[1][4] === 'TUNTAS');
  check('semua benar: salah 0', classSheet && classSheet.data[1][7] === 0);

  // 20 nomor salah konsisten dengan 10 benar (Q02..Q20 + Q30)
  const wrongIds = [...Array(19)].map((_, i) => 'Q' + String(i + 2).padStart(2, '0')).concat(['Q30']);
  const remedAnswers = {};
  wrongIds.forEach((id) => { remedAnswers[id] = { isCorrect: false }; });
  const remed = post({ ...base, name: 'Siswa Remedial', absen: 2, correctCount: 10, academicGrade: 40,
    answersJson: JSON.stringify(remedAnswers) });
  check('remedial tersimpan', remed.status === 'ok', remed);
  const row = classSheet && classSheet.data.find((r) => r[1] === 'Siswa Remedial');
  check('salah = 30 - 10 = 20', row && row[7] === 20, row);
  check('nomor salah sampai Q30 (konsisten, tanpa tanda)', row && row[8] === wrongIds.join(', '), row && row[8]);
  const tidakKonsisten = post({ ...base, name: 'Nomor Tidak Konsisten', absen: 22, correctCount: 20,
    answersJson: JSON.stringify({ Q02: { isCorrect: false } }) });
  const tkRow = classSheet.data.find((r) => r[1] === 'Nomor Tidak Konsisten');
  check('nomor salah tidak sesuai 30 − benar diberi tanda (tidak konsisten)',
    tidakKonsisten.status === 'ok' && tkRow && tkRow[8] === 'Q02 (tidak konsisten)', tkRow && tkRow[8]);
  check('KKM 33.3 (10 benar) -> REMEDIAL', row && row[3] === 33.3 && row[4] === 'REMEDIAL', row);

  // Batas KKM: 22 benar = REMEDIAL, 23 benar = TUNTAS (76.7)
  post({ ...base, name: 'Batas Dua Puluh Dua', absen: 3, correctCount: 22, academicGrade: 73.3 });
  const b22 = classSheet.data.find((r) => r[1] === 'Batas Dua Puluh Dua');
  check('22 benar (73.3) -> REMEDIAL', b22 && b22[3] === 73.3 && b22[4] === 'REMEDIAL', b22);
  post({ ...base, name: 'Batas Dua Puluh Tiga', absen: 4, correctCount: 23, academicGrade: 75 });
  const b23 = classSheet.data.find((r) => r[1] === 'Batas Dua Puluh Tiga');
  check('23 benar (76.7) -> TUNTAS (batas)', b23 && b23[3] === 76.7 && b23[4] === 'TUNTAS', b23);

  // Nilai DIHITUNG ULANG: nilai 1000 & 99 benar dari klien -> clamp 30 benar, nilai 100
  const clamp = post({ ...base, name: 'Nilai Klien Palsu', absen: 9, correctCount: 99, academicGrade: 1000, totalScore: 1000 });
  const clampRow = classSheet.data.find((r) => r[1] === 'Nilai Klien Palsu');
  check('clamp: correctCount 99 -> 30 dan nilai dihitung ulang 100 (bukan 1000)',
    clamp.status === 'ok' && clampRow && clampRow[6] === 30 && clampRow[3] === 100 && clampRow[5] === 100, clampRow);
  const neg = post({ ...base, name: 'Nilai Negatif', absen: 14, correctCount: -5, academicGrade: 50 });
  const negRow = classSheet.data.find((r) => r[1] === 'Nilai Negatif');
  check('clamp bawah: correctCount -5 -> 0 dan nilai 0', neg.status === 'ok' && negRow && negRow[6] === 0 && negRow[3] === 0, negRow);

  // Skor = nilai (0–100), bukan skor lama: totalScore 100000 diabaikan
  const skorRes = post({ ...base, name: 'Skor Nilai', absen: 5, correctCount: 23, academicGrade: 76.7, totalScore: 100000 });
  const skorRow = classSheet.data.find((r) => r[1] === 'Skor Nilai');
  check('Total Skor (kolom 6) = nilai 76.7 (bukan 100000)', skorRes.status === 'ok' && skorRow && skorRow[5] === 76.7 && skorRow[3] === 76.7, skorRow);

  // Netralisasi sel teks berawalan = + - @ (anti formula injection)
  const inj = post({ ...base, name: '=HYPERLINK("http://x","a")', absen: 10 });
  const injRow = classSheet.data.find((r) => typeof r[1] === 'string' && r[1].includes('HYPERLINK'));
  check('nama =HYPERLINK(...) dinetralkan dengan prefiks \'', inj.status === 'ok' && injRow && injRow[1].startsWith("'="), injRow && injRow[1]);
  const injIp = post({ ...base, name: 'Ip Berumus', absen: 15, ip: '+SUM(1,1)' });
  const injIpRow = classSheet.data.find((r) => r[1] === 'Ip Berumus');
  check('IP berawalan + dinetralkan', injIp.status === 'ok' && injIpRow && injIpRow[12] === "'+SUM(1,1)", injIpRow && injIpRow[12]);

  // Validasi identitas: absen 1–40 bilangan bulat, nama 2–60 karakter
  check('absen 0 ditolak', post({ ...base, name: 'Absen Nol', absen: 0 }).status === 'error');
  check('absen 41 ditolak', post({ ...base, name: 'Absen Empat Satu', absen: 41 }).status === 'error');
  check('absen 2.5 ditolak', post({ ...base, name: 'Absen Pecahan', absen: '2.5' }).status === 'error');
  check('nama 1 karakter ditolak', post({ ...base, name: 'A', absen: 16 }).status === 'error');
  check('nama 61 karakter ditolak', post({ ...base, name: 'N'.repeat(61), absen: 16 }).status === 'error');

  // Identitas: nama sama absen beda DITERIMA; identitas sama (spasi & kapitalisasi) DITOLAK
  const sameNameOtherAbsen = post({ ...base, absen: 11 });
  check('nama sama absen beda diterima', sameNameOtherAbsen.status === 'ok', sameNameOtherAbsen);
  const dupIdentity = post({ ...base, name: '  siswa   UJI ', absen: 1 });
  check('identitas sama (spasi ganda & kapitalisasi) ditolak sebagai skipped', dupIdentity.status === 'skipped', dupIdentity);

  // Kelas di luar XII A–C ditolak (XII D, XII F, dan kelas lama XI A)
  ['XII D', 'XII F', 'XI A'].forEach((cls) => {
    const r = post({ ...base, name: 'Kelas ' + cls, className: cls });
    check('kelas ' + cls + ' ditolak dengan status error', r.status === 'error' && /tidak dikenali/.test(r.message), r);
    check('kelas ' + cls + ' tidak membuat sheet', ss.getSheetByName(cls) === null);
  });
  check('XII C diterima', post({ ...base, name: 'Siswa C', absen: 6, className: 'XII C' }).status === 'ok');

  // Jadwal pengiriman: di luar jadwal ditolak; kiriman tertunda (queuedAt dalam jendela ujian, <= 7 hari) diterima
  setNow(gas, '2026-12-01T10:00:00+07:00'); // Selasa
  const luar = post({ ...base, name: 'Kirim Selasa', absen: 17 });
  check('kiriman di luar jadwal (Selasa) ditolak', luar.status === 'error' && /jadwal/.test(luar.message), luar);
  setNow(gas, '2026-12-03T10:00:00+07:00'); // Kamis: di luar jadwal
  const antre = post({ ...base, name: 'Antre Rabu', absen: 18, queuedAt: '2026-12-02T10:00:00+07:00' });
  check('kiriman tertunda (queuedAt Rabu 2 Des, sekarang Kamis) diterima', antre.status === 'ok', antre);
  const antreLama = post({ ...base, name: 'Antre Lama', absen: 19, queuedAt: '2026-11-25T10:00:00+07:00' });
  check('kiriman tertunda > 7 hari ditolak', antreLama.status === 'error', antreLama);
  const antreTanpa = post({ ...base, name: 'Antre Tanpa', absen: 20 });
  check('kiriman di luar jadwal tanpa queuedAt ditolak', antreTanpa.status === 'error', antreTanpa);
  const antreNonWin = post({ ...base, name: 'Antre Kamis', absen: 21, queuedAt: '2026-12-03T09:00:00+07:00' });
  check('kiriman tertunda dengan queuedAt di luar jendela (Kamis) ditolak', antreNonWin.status === 'error', antreNonWin);
  setNow(gas, '2026-12-02T10:00:00+07:00');

  // Status buka SAMA dengan doGet (isExamOpenNow_): override guru menang atas jadwal
  setProp('EXAM_OVERRIDE', 'manual_open');
  setNow(gas, '2026-12-03T09:00:00+07:00'); // Kamis
  const bukaManualKamis = post({ ...base, name: 'Buka Manual Kamis', absen: 23 });
  check('manual_open di hari Kamis: POST diterima', bukaManualKamis.status === 'ok', bukaManualKamis);
  setProp('EXAM_OVERRIDE', 'manual_closed');
  setNow(gas, '2026-12-02T10:00:00+07:00'); // Rabu 10:00, di dalam jadwal tetapi ditutup guru
  const tutupManualRabu = post({ ...base, name: 'Tutup Manual Rabu', absen: 24 });
  check('manual_closed di hari Rabu 10:00: POST tanpa queuedAt ditolak', tutupManualRabu.status === 'error', tutupManualRabu);
  const tutupManualAntre = post({ ...base, name: 'Tutup Manual Antre', absen: 25, queuedAt: '2026-12-02T09:30:00+07:00' });
  check('manual_closed: kiriman tertunda (queuedAt Rabu 09:30) tetap diterima', tutupManualAntre.status === 'ok', tutupManualAntre);
  const getTutup = getReq({});
  check('GET examIsOpen = false saat manual_closed', getTutup.examIsOpen === false, getTutup);
  setProp('EXAM_OVERRIDE', 'auto');
  setNow(gas, '2026-12-02T10:00:00+07:00');

  // Penanda kolom integritas (kumpul otomatis, tanpa layar penuh)
  const integ = post({ ...base, name: 'Integritas Auto', absen: 7, tabSwitches: 5, autoSubmitReason: 'batas-pelanggaran', lockdown: 'tanpa-fullscreen' });
  const integRow = classSheet.data.find((r) => r[1] === 'Integritas Auto');
  check('integritas: label kumpul otomatis', integ.status === 'ok' && integRow && integRow[10].includes('· Kumpul otomatis (batas pelanggaran)'), integRow && integRow[10]);
  check('integritas: label tanpa layar penuh', integRow && integRow[10].includes('· Tanpa layar penuh'), integRow && integRow[10]);
  const integBiasa = post({ ...base, name: 'Integritas Biasa', absen: 8, tabSwitches: 0, autoSubmitReason: null, lockdown: 'fullscreen' });
  const integBiasaRow = classSheet.data.find((r) => r[1] === 'Integritas Biasa');
  check('integritas: sesi layar penuh normal tanpa penanda tambahan', integBiasa.status === 'ok' && integBiasaRow && !integBiasaRow[10].includes('·'), integBiasaRow && integBiasaRow[10]);
  check('kolom 13 tetap (13 kolom, urutan tidak berubah)', classSheet.data[0].length === 13, classSheet.data[0].length);

  // -------------------------------------------------------------------------
  // 4. Token admin: setExamConfig & clearAllData (doPost & doGet)
  // -------------------------------------------------------------------------
  const cfgNoProp = post({ action: 'setExamConfig', override: 'auto', adminToken: 'apa-saja-123' });
  check('ADMIN_TOKEN belum diset: aksi admin ditolak dengan pesan cara mengatur',
    cfgNoProp.status === 'error' && /Atur Token Admin/.test(cfgNoProp.message), cfgNoProp);
  setProp('ADMIN_TOKEN', 'token-uji-12345');
  const cfgNoTok = post({ action: 'setExamConfig', override: 'auto' });
  check('setExamConfig tanpa token ditolak', cfgNoTok.status === 'error', cfgNoTok);
  const cfgBadTok = post({ action: 'setExamConfig', override: 'auto', adminToken: 'salah' });
  check('setExamConfig token salah ditolak', cfgBadTok.status === 'error', cfgBadTok);
  const cfgOk = post({ action: 'setExamConfig', isOpen: true, adminToken: 'token-uji-12345' });
  check('setExamConfig dengan token benar diterima', cfgOk.status === 'ok' && cfgOk.examIsOpen === true, cfgOk);
  setProp('EXAM_OVERRIDE', 'auto');
  const clrNoTok = post({ action: 'clearAllData' });
  check('clearAllData (doPost) tanpa token ditolak', clrNoTok.status === 'error', clrNoTok);
  const getNoTok = getReq({ action: 'setExamConfig', override: 'auto' });
  check('setExamConfig (doGet) tanpa token ditolak', getNoTok.status === 'error', getNoTok);
  const getClrNoTok = getReq({ action: 'clearAllData' });
  check('clearAllData (doGet) tanpa token ditolak', getClrNoTok.status === 'error', getClrNoTok);
  const getOk = getReq({ action: 'setExamConfig', override: 'auto', adminToken: 'token-uji-12345' });
  check('setExamConfig (doGet) dengan token benar diterima (tidak error; override auto tercatat)', getOk.status !== 'error' && getOk.overrideMode === 'auto', getOk);
  const clrOk = post({ action: 'clearAllData', adminToken: 'token-uji-12345' });
  check('clearAllData (doPost) dengan token benar diterima', clrOk.status === 'ok', clrOk);
  // Pembaca anonim (GET tanpa token) tidak menerima IP; token admin valid menerima IP
  const anon = getReq({ action: 'ping' });
  check('GET anonim: kolom IP (13) kosong, jumlah kolom tetap 13',
    anon.rows.length > 0 && anon.rows.every((r) => r.length === 13 && r[12] === ''), anon.rows[0]);
  const adm = getReq({ action: 'ping', adminToken: 'token-uji-12345' });
  check('GET dengan token admin valid: kolom IP terkirim', adm.rows.some((r) => r[12] !== ''), adm.rows[0]);
  const admSalah = getReq({ action: 'ping', adminToken: 'token-uji-1234' });
  check('GET dengan token prefiks (salah) tidak membuka IP', admSalah.rows.every((r) => r[12] === ''), admSalah.rows[0]);
  setProp('ADMIN_TOKEN', '');
  setNow(gas, '2026-12-02T10:00:00+07:00');
}

if (failures.length > 0) {
  console.error(`GAGAL ${failures.length} dari ${pass + failures.length} pemeriksaan:`);
  failures.forEach((item) => console.error(' - ' + item));
  console.error('Verdict: GAGAL');
  process.exit(1);
}

console.log(`Code.gs: ${pass} pemeriksaan lulus.`);
console.log('Verdict: LOLOS');
