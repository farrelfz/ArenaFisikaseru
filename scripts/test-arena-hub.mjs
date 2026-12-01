// Tes bundle arena.fisikaseru.com: menjalankan build lalu memeriksa hasilnya.
// Jalankan dari mana saja: node scripts/test-arena-hub.mjs
// Exit 0 bila semua cek lulus, selain itu exit 1.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build, SITE } from './build-arena-hub.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const result = build({ log: () => {} });
const DIST = result.dist;
const aasXiSrc = path.join(ROOT, 'AASFisikaXI');
const xiBuilt = result.built.includes('aas-fisika-xi');

let pass = 0;
const failures = [];
function check(label, fn) {
    try {
        fn();
        pass++;
    } catch (err) {
        failures.push(`${label}: ${err.message.split('\n')[0]}`);
    }
}

const exists = (rel) => fs.existsSync(path.join(DIST, rel));
const read = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');

// 1. Berkas hub dan sitemap
for (const f of ['index.html', '.htaccess', 'robots.txt', 'sitemap.xml']) {
    check(`hub memuat ${f}`, () => assert.ok(exists(f), `${f} tidak ada`));
}

// 2. Berkas runtime AAS Fisika XII
for (const f of ['index.html', 'pemulihan.html', 'css/style.css', 'js/config.js', 'assets/logo.svg']) {
    check(`aas-fisika-xii memuat ${f}`, () => assert.ok(exists(`aas-fisika-xii/${f}`), `${f} tidak ada`));
}

// 3. Berkas non-runtime tidak ikut terbit
for (const f of ['apps-script', 'docs', 'scripts', 'package.json', 'README.md']) {
    check(`aas-fisika-xii tidak memuat ${f}`, () => assert.ok(!exists(`aas-fisika-xii/${f}`), `${f} ikut terbit`));
}

// 4. Referensi relatif harus resolve ke dalam dist/arena-hub
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;
const REF = /(?:src|href)="([^"]*)"/g;
const pages = ['index.html', 'aas-fisika-xii/index.html', 'aas-fisika-xii/pemulihan.html'];
for (const page of pages) {
    const pageFile = path.join(DIST, page);
    const html = fs.readFileSync(pageFile, 'utf8');
    for (const m of html.matchAll(REF)) {
        const ref = m[1];
        if (ref === '' || EXTERNAL.test(ref)) continue;
        const target = ref.split(/[?#]/)[0];
        if (target === '') continue;
        check(`${page} -> ${ref} resolve`, () => {
            const abs = path.resolve(path.dirname(pageFile), target);
            assert.ok(abs === DIST || abs.startsWith(DIST + path.sep), `keluar dari bundle: ${ref}`);
            assert.ok(fs.existsSync(abs), `tidak ada: ${ref}`);
        });
    }
}

// 5. .htaccess
const htaccess = read('.htaccess');
check('.htaccess memuat Options -Indexes', () => assert.ok(htaccess.includes('Options -Indexes')));
check('.htaccess tidak memuat RewriteCond %{HTTPS}', () => assert.ok(!htaccess.includes('RewriteCond %{HTTPS}')));

// 6. Sitemap
const sitemap = read('sitemap.xml');
check('sitemap memuat aas-fisika-xii', () => assert.ok(sitemap.includes(`${SITE}/aas-fisika-xii/`)));
check('sitemap memuat beranda', () => assert.ok(sitemap.includes(`<loc>${SITE}/</loc>`)));

// 7. Tautan AAS Fisika XI hanya boleh ada bila folder sumbernya sudah ada
const hubHtml = read('index.html');
check('hub konsisten dengan keberadaan AASFisikaXI/', () => {
    if (!fs.existsSync(aasXiSrc)) {
        assert.ok(!hubHtml.includes('href="aas-fisika-xi/"'), 'hub memuat href="aas-fisika-xi/" padahal AASFisikaXI/ belum ada');
    }
});
check('build membangun aas-fisika-xi hanya bila folder sumber ada', () => {
    assert.equal(xiBuilt, fs.existsSync(aasXiSrc));
});

// 8. Zip
const zipCheck = result.zip ? spawnSync('unzip', ['-Z1', result.zip], { encoding: 'utf8' }) : { error: { code: 'ENOENT' } };
if (result.zip && zipCheck.error?.code !== 'ENOENT') {
    const list = zipCheck.stdout.split('\n');
    check('zip memuat .htaccess', () => assert.ok(list.includes('.htaccess')));
    check('zip memuat aas-fisika-xii/index.html', () => assert.ok(list.includes('aas-fisika-xii/index.html')));
} else {
    console.log('lewati cek zip: zip/unzip tidak tersedia atau zip tidak dibuat');
}

if (failures.length) {
    console.error(`GAGAL: ${failures.length} cek`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
}
console.log(`OK ${pass} cek`);
