// ==========================================================================
// SIMULASI 10 SISWA AAS FISIKA XII (30 SOAL: PG, PGK, B-S, MJ)
// Menjawab tiap butir dengan peluang benar tertentu (tanpa model AI / jaringan),
// lalu menilai lewat ExamModule.scoreAnswers agar skor sama dengan logika aplikasi.
// Keluaran: tabel ringkasan ke stdout (tidak menulis berkas).
// ==========================================================================

// Muat data master & modul (sama seperti test_simulations.js)
const diagrams = require('../js/data/diagrams.js');
Object.assign(global, diagrams); // questions.js membutuhkan SVG_FLUX_GRAPH (dimuat lebih dulu)
const { MASTER_QUESTIONS } = require('../js/data/questions.js');
const { CONFIG } = require('../js/config.js');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

// Muat modul browser dalam konteks vm berstub minimal (exam.js memakai global)
const root = path.join(__dirname, '..');
const storage = {};
const ctx = {
  console, Math, JSON, Intl, Buffer, btoa, atob, Date, Number, String, Array, Object,
  localStorage: {
    getItem: k => (k in storage ? storage[k] : null),
    setItem: (k, v) => { storage[k] = String(v); },
    removeItem: k => { delete storage[k]; },
  },
  document: { getElementById: () => ({ innerHTML: '', textContent: '', classList: { add() {}, remove() {}, contains() { return false; } }, style: {} }), querySelectorAll: () => [], addEventListener() {} },
  window: { addEventListener() {}, scrollTo() {} },
};
ctx.globalThis = ctx;
vm.createContext(ctx);
['config.js', 'data/diagrams.js', 'data/questions.js', 'state.js', 'utils/helpers.js', 'modules/exam.js'].forEach(f => {
  vm.runInContext(fs.readFileSync(path.join(root, 'js', f), 'utf8'), ctx, { filename: f });
});
const ExamModule = vm.runInContext('ExamModule', ctx);

const STUDENTS = [
  // Kelas XII A–C; peluang benar per butir mewakili karakteristik siswa (sisaDetik hanya durasi pengerjaan)
  { name: "Muhammad Zaidan Al-Farisi", className: "XII A", absen: 3, peluang: 0.93, sisaDetik: 1850 },
  { name: "Annisa Nabila Rahma", className: "XII A", absen: 14, peluang: 0.85, sisaDetik: 2100 },
  { name: "Rizky Dwi Pratama", className: "XII B", absen: 7, peluang: 0.80, sisaDetik: 2450 },
  { name: "Siti Sarah Nurhaliza", className: "XII B", absen: 21, peluang: 0.97, sisaDetik: 1980 },
  { name: "Ahmad Rayhan Kusuma", className: "XII C", absen: 5, peluang: 0.75, sisaDetik: 2300 },
  { name: "Fathia Zahra Azzahra", className: "XII C", absen: 18, peluang: 0.88, sisaDetik: 2200 },
  { name: "Bima Arya Wicaksana", className: "XII A", absen: 8, peluang: 0.70, sisaDetik: 1920 },
  { name: "Clarissa Aurelia Putri", className: "XII B", absen: 19, peluang: 0.90, sisaDetik: 2600 },
  { name: "Daffa Ibnu Hafidz", className: "XII C", absen: 11, peluang: 0.65, sisaDetik: 2150 },
  { name: "Kayla Salsabila Azka", className: "XII C", absen: 16, peluang: 0.83, sisaDetik: 2400 }
];

// Jawaban benar & salah per tipe; kunci diambil dari sesi (_withKey) seperti saat submit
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

function simulasiSiswa(peluang, sisaDetik) {
  const keyed = ExamModule._buildShuffledQuestions().map(q => ExamModule._withKey(q));
  const jawaban = keyed.map(q => (Math.random() < peluang ? jawabanBenar(q) : jawabanSalah(q)));
  const { correctCount, perQuestionDetail } = ExamModule.scoreAnswers(keyed, jawaban);
  // Skor murni (sama dengan finalizeSubmit): nilai = benar ÷ 30 × 100, totalScore = nilai
  const nilai = Number(((correctCount / CONFIG.TOTAL_QUESTIONS) * 100).toFixed(1));
  return { correctCount, nilai, totalScore: nilai, perQuestionDetail };
}

function runSimulation() {
  console.log(`=== SIMULASI ${STUDENTS.length} SISWA AAS FISIKA XII (${CONFIG.TOTAL_QUESTIONS} SOAL) ===`);
  console.log(`Bank soal: ${MASTER_QUESTIONS.length} butir | KKM ${CONFIG.ACADEMIC_KKM} (min. ${CONFIG.MIN_CORRECT_FOR_KKM} benar)\n`);

  const results = STUDENTS.map(s => {
    const r = simulasiSiswa(s.peluang, s.sisaDetik);
    return { ...s, ...r, durationSec: CONFIG.EXAM_DURATION_SECONDS - s.sisaDetik };
  });

  results.forEach((r, i) => {
    console.log(`[${i + 1}/${results.length}] ${r.name.padEnd(26)} (${r.className} Absen #${r.absen}) | Benar: ${r.correctCount}/${CONFIG.TOTAL_QUESTIONS} | Nilai: ${r.nilai}`);
  });

  console.log(`\n=== RINGKASAN PER KELAS & URUTAN ABSEN ===`);
  CONFIG.CLASSES.forEach(c => {
    const inClass = results.filter(r => r.className === c).sort((a, b) => a.absen - b.absen);
    if (inClass.length === 0) return;
    console.log(`\n[SHEET: ${c}]`);
    inClass.forEach(r => {
      console.log(`Absen #${String(r.absen).padStart(2, '0')} | ${r.name.padEnd(28)} | Nilai: ${r.nilai}`);
    });
  });
}

runSimulation();
