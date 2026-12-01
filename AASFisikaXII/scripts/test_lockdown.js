'use strict';
// ==========================================================================
// UJI LOCKDOWN UJIAN (Node, vm + stub DOM/fullscreen/localStorage)
// Mencakup: B1 sesi tersimpan dipulihkan (start & app.js), M1 kumpul tidak menunggu jaringan,
// M2 jawaban ditolak saat layar penuh tidak aktif + overlay dibuat ulang, M3 fullscreen webkit,
// pintasan (Ctrl+S ditahan, PrintScreen, klik-kanan sentuh), dan teks peringkat (M12).
// Jalankan: node scripts/test_lockdown.js   (exit 1 bila ada yang gagal)
// ==========================================================================
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FILES = [
    'js/config.js', 'js/data/diagrams.js', 'js/data/questions.js',
    'js/state.js', 'js/utils/helpers.js', 'js/modules/spreadsheet.js', 'js/modules/exam.js'
];
const APP_FILE = 'js/app.js';

let lulus = 0;
let gagal = 0;
function check(nama, kondisi, detail) {
    const suffix = detail !== undefined ? '  [' + detail + ']' : '';
    if (kondisi) { lulus++; console.log('LULUS  ' + nama + suffix); }
    else { gagal++; console.log('GAGAL  ' + nama + suffix); }
}

process.on('unhandledRejection', (err) => {
    gagal++;
    console.log('GAGAL  unhandledRejection: ' + (err && err.message ? err.message : err));
});

const tick = () => new Promise((r) => setImmediate(r));
const ev = (extra = {}) => Object.assign({ preventDefault() { this.prevented = true; } }, extra);
const dispatch = (list, e) => (list || []).slice().forEach((fn) => fn(e));

function makeEl(id) {
    const classes = new Set();
    return {
        id, value: '', textContent: '', innerHTML: '', disabled: false, className: '', style: {},
        _listeners: {},
        classList: {
            add: (...c) => c.forEach((x) => classes.add(x)),
            remove: (...c) => c.forEach((x) => classes.delete(x)),
            contains: (x) => classes.has(x),
            toggle: (x, force) => { const on = force === undefined ? !classes.has(x) : !!force; if (on) classes.add(x); else classes.delete(x); return on; }
        },
        addEventListener(t, fn) { (this._listeners[t] ||= []).push(fn); },
        appendChild(c) { return c; },
        insertBefore() {}, querySelector() { return null; }, querySelectorAll() { return []; }
    };
}

// opts: fs = 'promise' | 'promise-denied' | 'webkit-none' | 'webkit-ok' | 'webkit-error' | undefined
//       app = true (muat js/app.js, tanpa ExamModule.init manual) ; fetch ; matchMedia
function build(opts = {}) {
    const els = {};
    const removed = new Set();
    const getEl = (id) => (els[id] ||= makeEl(id));
    const docL = {};
    const winL = {};
    const documentElement = {};

    if (opts.fs === 'promise') documentElement.requestFullscreen = () => { document.fullscreenElement = {}; return Promise.resolve(); };
    if (opts.fs === 'promise-denied') documentElement.requestFullscreen = () => Promise.reject(new Error('denied'));
    if (opts.fs === 'webkit-none') documentElement.webkitRequestFullscreen = () => undefined;
    if (opts.fs === 'webkit-ok') {
        documentElement.webkitRequestFullscreen = () => {
            setTimeout(() => { document.webkitFullscreenElement = {}; dispatch(docL.webkitfullscreenchange, ev()); }, 20);
        };
    }
    if (opts.fs === 'webkit-error') {
        documentElement.webkitRequestFullscreen = () => {
            setTimeout(() => dispatch(docL.webkitfullscreenerror, ev()), 20);
        };
    }

    const document = {
        hidden: false, fullscreenElement: null, webkitFullscreenElement: null, documentElement,
        exitFullscreen() { return Promise.resolve(); },
        getElementById: (id) => (removed.has(id) ? null : getEl(id)),
        querySelector: () => null, querySelectorAll: () => [],
        createElement: () => makeEl(''),
        head: { appendChild() {} },
        body: {
            appendChild(c) { if (c.id) { removed.delete(c.id); els[c.id] = c; } return c; }
        },
        addEventListener(t, fn) { (docL[t] ||= []).push(fn); },
        removeEventListener(t, fn) { docL[t] = (docL[t] || []).filter((f) => f !== fn); }
    };

    const store = new Map();
    const storage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k)
    };
    const toasts = [];
    const fetchCalls = [];
    const ctx = {
        document,
        localStorage: storage,
        window: {
            addEventListener(t, fn) { (winL[t] ||= []).push(fn); },
            scrollTo() {},
            location: { search: '', hash: '' },
            matchMedia: opts.matchMedia
        },
        console: { log() {}, error() {}, warn() {}, info() {} },
        setTimeout, clearTimeout,
        setInterval: (fn) => { ctx.__tick = fn; return 1; },
        clearInterval: () => {},
        // Tanpa AbortController di konteks: tidak ada timer 20 detik yang menggantung
        fetch: opts.fetch || ((url) => { fetchCalls.push(url); return Promise.reject(new Error('offline')); }),
        btoa: (s) => Buffer.from(s, 'utf8').toString('base64'),
        atob: (s) => Buffer.from(s, 'base64').toString('utf8'),
        URLSearchParams,
        __toasts: toasts
    };
    const vctx = vm.createContext(ctx);
    const run = (code) => vm.runInContext(code, vctx);

    for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), vctx, { filename: f });
    run('Utils.showToast = (m, ok) => { __toasts.push(String(m)); };');
    run('CONFIG.SYNC_RETRY.MAX_ATTEMPTS = 1;'); // tanpa jeda backoff saat fetch gagal
    if (opts.app) {
        run('lucide = { createIcons() {} };');
        run('TeacherAdminModule = { updateAuthUI() {}, renderPanel() {} };');
        run('LeaderboardModule = { render() {}, renderFullTable() {} };');
        run('Utils.detectIp = () => new Promise(() => {});'); // deteksi IP tidak pernah selesai
        vm.runInContext(fs.readFileSync(path.join(ROOT, APP_FILE), 'utf8'), vctx, { filename: APP_FILE });
    } else {
        run('ExamModule.init();');
    }
    run("State.examConfig.overrideMode = 'manual_open';");
    getEl('screen-active-exam').classList.add('hidden');
    getEl('screen-review').classList.add('hidden');
    getEl('modal-submit-exam').classList.add('hidden');

    return {
        vctx, ctx, run, getEl, docL, winL, toasts, document, store, fetchCalls,
        remove(id) { removed.add(id); delete els[id]; }
    };
}

const KEY = 'aasfisika12_78_active_exam_session_v1';
const sess = (env) => env.run('State.activeSession');
const sw = (env) => sess(env).tabSwitches;
const guardDisplay = (env) => { const g = env.document.getElementById('exam-fullscreen-guard'); return g ? g.style.display : null; };
const pgIdx = (env) => env.run('State.activeSession.questions.findIndex(q => !q.type || q.type === "pg")');
const snapshot = (env) => JSON.stringify([sess(env).selectedAnswers, sess(env).currentIndex, sess(env).doubtFlags]);

function fill(env, name, cls, absen) {
    env.getEl('input-name').value = name;
    env.getEl('input-class').value = cls;
    env.getEl('input-absen').value = String(absen);
}
async function startExam(env, name, cls, absen) {
    fill(env, name, cls, absen);
    await env.run('ExamModule.start()');
}
function storedSession(env, over = {}) {
    const base = {
        name: 'Dewi', className: 'XII C', absen: 2, ip: '10.0.0.5',
        startTimeMs: Date.now() - 60 * 60 * 1000,
        questions: env.run('ExamModule._buildShuffledQuestions()'),
        currentIndex: 0, selectedAnswers: {}, doubtFlags: {}, tabSwitches: 1, lockdown: 'tanpa-fullscreen'
    };
    env.store.set(KEY, JSON.stringify(Object.assign(base, over)));
    return base;
}
function spyPush(env) {
    const calls = [];
    const SS = env.run('SpreadsheetService');
    const orig = SS.pushRecord;
    SS.pushRecord = function (r) { calls.push(JSON.parse(JSON.stringify(r))); return orig.call(this, r); };
    return calls;
}

// ---------------------------------------------------------------------------
// B1: sesi tersimpan tidak boleh di-reset oleh Mulai
// ---------------------------------------------------------------------------
async function sectionB1() {
    console.log('\n--- B1: sesi tersimpan dipulihkan (bukan di-reset) ---');

    // 4 pelanggaran tersimpan + 60 menit berjalan -> Mulai harus memulihkan, +1 = 5 -> kumpul otomatis
    let env = build();
    const s4 = storedSession(env, { tabSwitches: 4 });
    const pushes = spyPush(env);
    await startExam(env, 'dewi', 'xii c', 2); // identitas sama (beda kapitalisasi/spasi)
    await tick(); await tick();
    const rec = pushes[0];
    check('B1a start() dengan sesi tersimpan: tidak membuat sesi baru', pushes.length === 1 && rec && rec.name === 'Dewi');
    check('B1b tabSwitches >= 5 (4 + 1 dari pemulihan) atau terkumpul otomatis',
        (rec && rec.tabSwitches >= 5) || (rec && rec.autoSubmitReason === 'batas-pelanggaran'),
        rec ? 'tabSwitches=' + rec.tabSwitches + ' reason=' + rec.autoSubmitReason : 'tanpa rekaman');
    check('B1c elapsed tidak reset: durasi rekaman sekitar 60 menit',
        rec && rec.durationSec >= 3599 && rec.durationSec <= 3700, rec ? 'durationSec=' + rec.durationSec : '');
    check('B1d pemulihan memakai startTimeMs tersimpan (bukan waktu Mulai)',
        rec && Math.abs(rec.durationSec - Math.floor((Date.now() - s4.startTimeMs) / 1000)) <= 5);

    // Pemulihan tanpa auto-submit: startTimeMs harus tetap sama, pelanggaran naik 1
    env = build();
    const s1 = storedSession(env, { tabSwitches: 1 });
    await startExam(env, 'Dewi', 'XII C', 2);
    check('B1e pulih tanpa batas: startTimeMs sama dengan tersimpan & pelanggaran 1 -> 2',
        sess(env).startTimeMs === s1.startTimeMs && sw(env) === 2, 'start=' + sess(env).startTimeMs + ' sw=' + sw(env));
    check('B1f sesi tersimpan tetap ada setelah pemulihan', env.store.has(KEY));

    // Identitas berbeda: tolak, jangan buat sesi baru, sesi tersimpan tetap utuh
    env = build();
    const s5 = storedSession(env, { tabSwitches: 1 });
    await startExam(env, 'Eko', 'XII C', 3);
    check('B1g identitas beda: ditolak dengan pesan nama pemilik sesi',
        env.toasts.some((t) => t === 'Ada ujian yang belum selesai atas nama Dewi di perangkat ini'), env.toasts.slice(-1)[0]);
    check('B1h identitas beda: tidak ada sesi baru, sesi tersimpan utuh',
        sess(env).startTimeMs === 0 && env.store.has(KEY) && JSON.parse(env.store.get(KEY)).startTimeMs === s5.startTimeMs);
}

// B1 di tingkat app.js: pemulihan harus terjadi sebelum deteksi IP selesai
async function sectionB1App() {
    console.log('\n--- B1 (app.js): pulih sebelum deteksi IP ---');
    const env = build({ app: true });
    const s = storedSession(env, { tabSwitches: 1 });
    env.winL.DOMContentLoaded[0]();
    await tick(); await tick();
    check('B1app layar ujian tampil walau deteksi IP belum selesai',
        !env.getEl('screen-active-exam').classList.contains('hidden') && env.getEl('screen-lobby').classList.contains('hidden'));
    check('B1app sesi dipulihkan dengan startTimeMs tersimpan', sess(env).startTimeMs === s.startTimeMs && sw(env) === 2, 'sw=' + sw(env));
    await env.run('ExamModule.start()');
    check('B1app Mulai setelahnya tidak mereset sesi', sess(env).startTimeMs === s.startTimeMs && sw(env) === 2 ? true : false);

    // M12: teks peringkat tanpa unsur kecepatan
    env.run('App.bindDynamicConfigToUI()');
    const hero = env.getEl('hero-duration-desc').innerHTML;
    check('M12 teks peringkat: murni nilai, tanpa "efisiensi waktu"',
        hero.includes('Peringkat ditentukan murni oleh nilai (jumlah jawaban benar); waktu pengerjaan tidak memengaruhi peringkat.') && !hero.includes('efisiensi waktu'));
}

// ---------------------------------------------------------------------------
// M1: hasil tampil segera; kirim ke spreadsheet di latar
// ---------------------------------------------------------------------------
async function sectionM1() {
    console.log('\n--- M1: kumpul tidak menunggu webhook yang menggantung ---');
    const env = build({ fs: 'promise', fetch: () => { fetchCount++; return new Promise(() => {}); } });
    let fetchCount = 0;
    env.store.set(env.run('CONFIG.STORAGE_KEYS.WEBHOOK'), 'https://script.example.invalid/exec');

    await startExam(env, 'Andi', 'XII A', 1);
    const pIdx = pgIdx(env);
    env.run(`State.activeSession.currentIndex = ${pIdx}`);
    env.run('ExamModule.selectOption(1)');
    // Keluar lalu masuk layar penuh sebelum kumpul (kondisi normal siswa)
    env.document.fullscreenElement = null;
    dispatch(env.docL.fullscreenchange, ev());
    env.document.fullscreenElement = {};
    dispatch(env.docL.fullscreenchange, ev());

    const outcome = await Promise.race([
        env.run('ExamModule.finalizeSubmit()').then(() => 'selesai'),
        new Promise((r) => setTimeout(() => r('menggantung'), 2000))
    ]);
    check('M1a finalizeSubmit tidak menunggu webhook (selesai < 2 s)', outcome === 'selesai', outcome);
    check('M1b layar hasil tampil', !env.getEl('screen-review').classList.contains('hidden') && env.getEl('screen-active-exam').classList.contains('hidden'));
    check('M1c examActive false & startTimeMs 0', env.run('ExamModule._examActive()') === false && sess(env).startTimeMs === 0);
    check('M1d ACTIVE_SESSION dihapus', env.store.get(KEY) === undefined);
    check('M1e overlay fullscreen hilang', guardDisplay(env) !== 'flex');
    check('M1f rekaman tersimpan lokal', env.run('State.leaderboardRecords.length') === 1);
    check('M1g pengiriman tetap dicoba di latar', fetchCount >= 1, 'fetch=' + fetchCount);

    const before = snapshot(env);
    env.run('ExamModule.selectOption(2)');
    env.run('ExamModule.navigate(1)');
    dispatch(env.docL.keydown, ev({ key: 'c' }));
    check('M1h setelah selesai jawaban tidak bisa diubah', snapshot(env) === before);
}

// ---------------------------------------------------------------------------
// M2: jawaban ditolak saat layar penuh tidak aktif; overlay dibuat ulang di tick
// ---------------------------------------------------------------------------
async function sectionM2() {
    console.log('\n--- M2: overlay layar penuh memblokir jawaban ---');
    const env = build({ fs: 'promise' });
    await startExam(env, 'Andi', 'XII A', 1);
    check('M2a mulai layar penuh: lockdown fullscreen & overlay tidak tampil', sess(env).lockdown === 'fullscreen' && guardDisplay(env) !== 'flex');

    const idx = pgIdx(env);
    env.run(`State.activeSession.currentIndex = ${idx}`);
    dispatch(env.docL.keydown, ev({ key: 'b' }));
    check('M2b (sanity) saat layar penuh, tombol B memilih opsi', sess(env).selectedAnswers[idx] === 1, String(sess(env).selectedAnswers[idx]));

    env.document.fullscreenElement = null;
    dispatch(env.docL.fullscreenchange, ev());
    check('M2c keluar layar penuh: overlay tampil & 1 pelanggaran', guardDisplay(env) === 'flex' && sw(env) === 1, 'display=' + guardDisplay(env) + ' sw=' + sw(env));

    const before = snapshot(env);
    env.run('ExamModule.selectOption(2)');
    dispatch(env.docL.keydown, ev({ key: 'c' }));
    env.run('ExamModule.toggleStatement(0)');
    env.run('ExamModule.navigate(1)');
    env.run('ExamModule.jumpTo(0)');
    env.run('ExamModule.toggleDoubt()');
    check('M2d klik/keyboard/navigasi saat overlay ditolak', snapshot(env) === before);

    env.remove('exam-fullscreen-guard');
    check('M2e overlay terhapus dari DOM', env.document.getElementById('exam-fullscreen-guard') === null);
    env.ctx.__tick();
    const g = env.document.getElementById('exam-fullscreen-guard');
    check('M2f tick berikutnya membuat ulang overlay', g !== null && g.style.display === 'flex');
    check('M2g pembuatan ulang tidak menambah pelanggaran', sw(env) === 1, 'sw=' + sw(env));
    dispatch(env.docL.keydown, ev({ key: 'c' }));
    check('M2h jawaban tetap ditolak setelah overlay dibuat ulang', snapshot(env) === before);

    env.document.fullscreenElement = {};
    dispatch(env.docL.fullscreenchange, ev());
    check('M2i kembali layar penuh: overlay hilang', guardDisplay(env) === 'none');
    env.run('ExamModule.selectOption(2)');
    check('M2j kembali layar penuh: jawaban diterima lagi', sess(env).selectedAnswers[idx] === 2);
}

// ---------------------------------------------------------------------------
// M3: API webkit tanpa Promise tidak boleh dianggap berhasil tanpa fullscreen sungguhan
// ---------------------------------------------------------------------------
async function sectionM3() {
    console.log('\n--- M3: fullscreen webkit ---');

    let env = build({ fs: 'webkit-none' });
    const t0 = Date.now();
    await startExam(env, 'Andi', 'XII A', 1);
    check('M3a webkit tanpa Promise & tidak pernah fullscreen: tidak dianggap fullscreen',
        sess(env).startTimeMs === 0 && env.run('ExamModule._isFullscreen()') === false, 'startTimeMs=' + sess(env).startTimeMs);
    check('M3b menunggu sekitar 1,5 s sebelum menyerah', Date.now() - t0 >= 1400, (Date.now() - t0) + ' ms');
    check('M3c pesan layar penuh ditampilkan', env.toasts.some((t) => t.includes('layar penuh')), env.toasts.slice(-1)[0]);

    env = build({ fs: 'webkit-ok' });
    await startExam(env, 'Andi', 'XII A', 1);
    check('M3d webkit dengan webkitfullscreenchange sungguhan: ujian dimulai (fullscreen)',
        sess(env).startTimeMs > 0 && sess(env).lockdown === 'fullscreen', 'lockdown=' + sess(env).lockdown);

    env = build({ fs: 'webkit-error' });
    const t1 = Date.now();
    await startExam(env, 'Andi', 'XII A', 1);
    check('M3e webkit fullscreenerror: ditolak tanpa menunggu timeout penuh',
        sess(env).startTimeMs === 0 && Date.now() - t1 < 1200, (Date.now() - t1) + ' ms');

    env = build({ fs: 'promise-denied' });
    await startExam(env, 'Andi', 'XII A', 1);
    check('M3f API Promise ditolak: ujian tidak dimulai', sess(env).startTimeMs === 0);
}

// ---------------------------------------------------------------------------
// Pelanggaran: pintasan, ditahan, sentuhan, PrintScreen, cetak
// ---------------------------------------------------------------------------
async function sectionPelanggaran() {
    console.log('\n--- Pelanggaran (MINOR) ---');

    let env = build();
    await startExam(env, 'Andi', 'XII A', 1);
    const idx = pgIdx(env);
    env.run(`State.activeSession.currentIndex = ${idx}`);
    env.run('ExamModule.selectOption(1)');
    check('MIN0 tanpa layar penuh (tanpa-fullscreen): jawaban tetap diterima', sess(env).selectedAnswers[idx] === 1);

    const ctrlS = ev({ key: 's', ctrlKey: true });
    dispatch(env.docL.keydown, ctrlS);
    check('MIN1 Ctrl+S ditekan: 1 pelanggaran & diblokir', sw(env) === 1 && ctrlS.prevented === true, 'sw=' + sw(env));
    for (let i = 0; i < 4; i++) dispatch(env.docL.keydown, ev({ key: 's', ctrlKey: true, repeat: true }));
    check('MIN2 Ctrl+S ditahan (repeat): tetap 1 pelanggaran, tetap diblokir', sw(env) === 1, 'sw=' + sw(env));

    const cmTouch = ev({ pointerType: 'touch' });
    dispatch(env.docL.contextmenu, cmTouch);
    check('MIN3 klik-kanan sentuh: diblokir, tidak dihitung', cmTouch.prevented === true && sw(env) === 1, 'sw=' + sw(env));
    const cmMouse = ev({});
    dispatch(env.docL.contextmenu, cmMouse);
    check('MIN4 klik-kanan mouse: diblokir & dihitung', cmMouse.prevented === true && sw(env) === 2, 'sw=' + sw(env));

    env = build({ matchMedia: () => ({ matches: true }) });
    await startExam(env, 'Andi', 'XII A', 1);
    dispatch(env.docL.contextmenu, ev({}));
    check('MIN5 perangkat layar sentuh (pointer: coarse): contextmenu tidak dihitung', sw(env) === 0, 'sw=' + sw(env));

    env = build();
    await startExam(env, 'Andi', 'XII A', 1);
    dispatch(env.docL.keyup, ev({ key: 'PrintScreen' }));
    check('MIN6 PrintScreen hanya keyup: dihitung 1', sw(env) === 1, 'sw=' + sw(env));

    env = build();
    await startExam(env, 'Andi', 'XII A', 1);
    dispatch(env.docL.keydown, ev({ key: 'PrintScreen' }));
    dispatch(env.docL.keyup, ev({ key: 'PrintScreen' }));
    check('MIN7 PrintScreen keydown lalu keyup: dihitung 1 (tidak ganda)', sw(env) === 1, 'sw=' + sw(env));

    env = build();
    await startExam(env, 'Andi', 'XII A', 1);
    dispatch(env.winL.beforeprint, ev());
    check('MIN8 cetak (beforeprint): dihitung 1', sw(env) === 1, 'sw=' + sw(env));

    env = build({ fs: 'promise' });
    await startExam(env, 'Andi', 'XII A', 1);
    env.document.hidden = true;
    dispatch(env.docL.visibilitychange, ev());
    env.document.fullscreenElement = null;
    dispatch(env.docL.fullscreenchange, ev());
    check('MIN9 pindah tab + keluar layar penuh serentak: dedupe, dihitung 1', sw(env) === 1, 'sw=' + sw(env));
}

(async () => {
    const bagian = [
        ['B1', sectionB1], ['B1-app', sectionB1App], ['M1', sectionM1],
        ['M2', sectionM2], ['M3', sectionM3], ['Pelanggaran', sectionPelanggaran]
    ];
    for (const [nama, fn] of bagian) {
        try {
            await fn();
        } catch (err) {
            gagal++;
            console.log('GAGAL  bagian ' + nama + ' melempar error: ' + (err && err.stack ? err.stack.split('\n').slice(0, 3).join(' | ') : err));
        }
    }
    console.log('\nLOCKDOWN: ' + lulus + ' LULUS, ' + gagal + ' GAGAL');
    console.log(gagal === 0 ? 'VERDICT: LOLOS' : 'VERDICT: GAGAL');
    process.exitCode = gagal === 0 ? 0 : 1;
})();
