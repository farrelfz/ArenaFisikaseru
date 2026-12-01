// Verifikasi bank soal AAS Fisika XII terhadap rekapitulasi kunci naskah PAS.
// Jalankan: node scripts/verify-questions.js
// Keluar 0 bila lulus, 1 bila gagal.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const diagramsSrc = fs.readFileSync(path.join(root, 'js', 'data', 'diagrams.js'), 'utf8');
const questionsSrc = fs.readFileSync(path.join(root, 'js', 'data', 'questions.js'), 'utf8');

// Jalankan kedua berkas dalam satu konteks agar SVG_FLUX_GRAPH terlihat oleh questions.js
const sandbox = { module: { exports: {} } };
vm.createContext(sandbox);
vm.runInContext(
    diagramsSrc + '\n;' + questionsSrc +
    '\n;globalThis.__out = { MASTER_QUESTIONS, QUESTIONS_RESERVE, SVG_FLUX_GRAPH };',
    sandbox,
    { filename: 'js/data/bundle.js' }
);
const { MASTER_QUESTIONS, QUESTIONS_RESERVE, SVG_FLUX_GRAPH } = sandbox.__out;

// Kunci dari tabel "Rekapitulasi Cepat Kunci Jawaban" (naskah PAS, nomor 1-based)
const EXPECTED = {
    1: 'B', 2: [2, 3, 4], 3: 'BSB', 4: 'B', 5: [1, 3, 4],
    6: { 1: 'C', 2: 'D', 3: 'A' }, 7: 'C', 8: 'BSB', 9: 'C', 10: [1, 3, 4],
    11: { 1: 'C', 2: 'A', 3: 'D' }, 12: 'D', 13: 'BBS', 14: 'C', 15: [1, 2, 3],
    16: 'B', 17: 'BSB', 18: 'C', 19: { 1: 'C', 2: 'E', 3: 'A', 4: 'B' }, 20: 'A',
    21: 'B', 22: [1, 3, 4], 23: 'D', 24: [1, 2, 3], 25: 'BBS',
    26: { 1: 'C', 2: 'A', 3: 'D' }, 27: 'BBS', 28: 'B', 29: [1, 2, 3], 30: 'C'
};

// Jenis per nomor (rekap naskah)
const EXPECTED_TYPE = {};
[1, 4, 7, 9, 12, 14, 16, 18, 20, 21, 23, 28, 30].forEach(n => EXPECTED_TYPE[n] = 'pg');
[2, 5, 10, 15, 22, 24, 29].forEach(n => EXPECTED_TYPE[n] = 'pgk');
[3, 8, 13, 17, 25, 27].forEach(n => EXPECTED_TYPE[n] = 'bs');
[6, 11, 19, 26].forEach(n => EXPECTED_TYPE[n] = 'mj');

const errors = [];
const fail = (msg) => errors.push(msg);
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const letter = (i) => String.fromCharCode(65 + i);
const isIdx = (v, max) => Number.isInteger(v) && v >= 0 && v < max;
// Tag HTML yang boleh muncul; selain itu dianggap teks belum diformat
const suspicious = (s) => /10-\d|\bVef\b|\bVpp\b|\bXL\b|\bXC\b|\bcm2\b|\bm2\b|\bI2R\b|\bR2\b/.test(s);

if (!Array.isArray(MASTER_QUESTIONS)) fail('MASTER_QUESTIONS bukan array');
const list = Array.isArray(MASTER_QUESTIONS) ? MASTER_QUESTIONS : [];

if (list.length !== 30) fail(`jumlah soal ${list.length}, harus 30`);

const seenIds = new Set();
list.forEach((q, i) => {
    const n = i + 1;
    const tag = `Q${String(n).padStart(2, '0')}`;
    if (q.id !== tag) fail(`${tag}: id "${q.id}" tidak berurutan/unik`);
    if (seenIds.has(q.id)) fail(`${tag}: id ganda`);
    seenIds.add(q.id);
    if (q.num !== n) fail(`${tag}: num ${q.num} harus ${n}`);

    if (!['pg', 'pgk', 'bs', 'mj'].includes(q.type)) {
        fail(`${tag}: type "${q.type}" tidak valid`);
        return;
    }
    if (q.type !== EXPECTED_TYPE[n]) fail(`${tag}: type ${q.type}, rekap naskah ${EXPECTED_TYPE[n]}`);

    if (!isStr(q.topic)) fail(`${tag}: topic kosong`);
    if (!isStr(q.question)) fail(`${tag}: question kosong`);
    if (!isStr(q.explanation)) fail(`${tag}: explanation kosong`);
    if (n === 10) {
        if (q.diagram !== SVG_FLUX_GRAPH) fail(`${tag}: diagram harus SVG_FLUX_GRAPH`);
    } else if (q.diagram !== null) {
        fail(`${tag}: diagram harus null`);
    }

    const texts = [q.question, q.explanation];
    const checkStrArr = (arr, len, label) => {
        if (!Array.isArray(arr) || arr.length !== len) {
            fail(`${tag}: ${label} harus array panjang ${len}`);
            return false;
        }
        arr.forEach((s, k) => {
            if (!isStr(s)) fail(`${tag}: ${label}[${k}] kosong`);
            texts.push(s);
        });
        return true;
    };

    if (q.type === 'pg') {
        checkStrArr(q.options, 5, 'options');
        if (!isIdx(q.correctIndex, 5)) fail(`${tag}: correctIndex di luar 0..4`);
        else if (EXPECTED[n] !== letter(q.correctIndex)) {
            fail(`${tag}: kunci ${letter(q.correctIndex)}, rekap ${EXPECTED[n]}`);
        }
    } else if (q.type === 'pgk') {
        checkStrArr(q.statements, 5, 'statements');
        const cs = q.correctSet;
        if (!Array.isArray(cs) || cs.length !== 3 || new Set(cs).size !== 3 || !cs.every(v => isIdx(v, 5))) {
            fail(`${tag}: correctSet harus tepat 3 indeks unik 0..4`);
        } else {
            const got = cs.map(v => v + 1).sort((a, b) => a - b);
            if (JSON.stringify(got) !== JSON.stringify(EXPECTED[n])) {
                fail(`${tag}: kunci pernyataan ${got}, rekap ${EXPECTED[n]}`);
            }
        }
    } else if (q.type === 'bs') {
        checkStrArr(q.statements, 3, 'statements');
        const cb = q.correctBools;
        if (!Array.isArray(cb) || cb.length !== 3 || !cb.every(v => typeof v === 'boolean')) {
            fail(`${tag}: correctBools harus 3 boolean`);
        } else {
            const got = cb.map(v => (v ? 'B' : 'S')).join('');
            if (got !== EXPECTED[n]) fail(`${tag}: kunci B-S ${got}, rekap ${EXPECTED[n]}`);
        }
    } else if (q.type === 'mj') {
        if (!Array.isArray(q.premises) || q.premises.length < 1) {
            fail(`${tag}: premises kosong`);
        } else {
            q.premises.forEach((s, k) => { if (!isStr(s)) fail(`${tag}: premises[${k}] kosong`); texts.push(s); });
        }
        checkStrArr(q.choices, 5, 'choices');
        const cp = q.correctPairs;
        const np = Array.isArray(q.premises) ? q.premises.length : -1;
        if (!Array.isArray(cp) || cp.length !== np || !cp.every(v => isIdx(v, 5))) {
            fail(`${tag}: correctPairs harus ${np} indeks 0..4`);
        } else {
            const got = {};
            cp.forEach((v, k) => { got[k + 1] = letter(v); });
            if (JSON.stringify(got) !== JSON.stringify(EXPECTED[n])) {
                fail(`${tag}: kunci menjodohkan ${JSON.stringify(got)}, rekap ${JSON.stringify(EXPECTED[n])}`);
            }
        }
    }

    texts.forEach(s => {
        if (typeof s === 'string' && suspicious(s)) fail(`${tag}: teks belum diformat (sup/sub): "${s.slice(0, 60)}..."`);
    });
});

if (!Array.isArray(QUESTIONS_RESERVE)) fail('QUESTIONS_RESERVE harus array');
if (typeof SVG_FLUX_GRAPH !== 'string' || !SVG_FLUX_GRAPH.startsWith('<svg')) fail('SVG_FLUX_GRAPH tidak valid');

if (errors.length) {
    console.error(`GAGAL: ${errors.length} temuan`);
    errors.forEach(e => console.error(' - ' + e));
    process.exit(1);
}
console.log(`OK ${list.length} soal`);
