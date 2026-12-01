// Membangun bundle statis untuk arena.fisikaseru.com (hPanel).
// Hasil: dist/arena-hub/ dan dist/arena-hub.zip (isi zip langsung di root).
//
// Jalankan dari mana saja: node scripts/build-arena-hub.mjs
// Hanya memakai modul bawaan Node; zip dipakai bila tersedia.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HUB_SRC = path.join(ROOT, 'arena-hub');
const DIST = path.join(ROOT, 'dist');
const DIST_HUB = path.join(DIST, 'arena-hub');
const DIST_ZIP = path.join(DIST, 'arena-hub.zip');

export const SITE = 'https://arena.fisikaseru.com';
const DEFAULT_INCLUDE = ['index.html', 'pemulihan.html', 'css', 'js', 'assets'];

// Tambah arena baru di sini (mis. AAS Fisika XI) setelah folder sumbernya ada.
export const ARENAS = [
    { slug: 'aas-fisika-xii', source: 'AASFisikaXII', include: DEFAULT_INCLUDE },
    { slug: 'aas-fisika-xi', source: 'AASFisikaXI', include: DEFAULT_INCLUDE },
];

function countFiles(dir) {
    let n = 0;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, entry.name);
        n += entry.isDirectory() ? countFiles(p) : 1;
    }
    return n;
}

export function build({ log = console.log } = {}) {
    fs.rmSync(DIST_HUB, { recursive: true, force: true });
    fs.rmSync(DIST_ZIP, { force: true });
    fs.mkdirSync(DIST_HUB, { recursive: true });

    fs.cpSync(HUB_SRC, DIST_HUB, { recursive: true });

    const built = [];
    for (const arena of ARENAS) {
        const src = path.join(ROOT, arena.source);
        if (!fs.existsSync(src)) {
            log(`lewati ${arena.slug}: folder ${arena.source}/ belum ada`);
            continue;
        }
        if (!fs.existsSync(path.join(src, 'index.html'))) {
            throw new Error(`${arena.source}/ ada tetapi tidak memiliki index.html`);
        }
        const dest = path.join(DIST_HUB, arena.slug);
        fs.mkdirSync(dest, { recursive: true });
        for (const entry of arena.include) {
            const from = path.join(src, entry);
            if (fs.existsSync(from)) {
                fs.cpSync(from, path.join(dest, entry), { recursive: true });
            }
        }
        built.push(arena.slug);
    }

    const urls = [`${SITE}/`, ...built.map((slug) => `${SITE}/${slug}/`)];
    const sitemap =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map((u) => `  <url><loc>${u}</loc></url>\n`).join('') +
        '</urlset>\n';
    fs.writeFileSync(path.join(DIST_HUB, 'sitemap.xml'), sitemap);

    const files = countFiles(DIST_HUB);

    let zip = null;
    const z = spawnSync('zip', ['-qr', '../arena-hub.zip', '.'], { cwd: DIST_HUB, encoding: 'utf8' });
    if (z.error && z.error.code === 'ENOENT') {
        log('peringatan: perintah zip tidak ditemukan; arena-hub.zip tidak dibuat');
    } else if (z.status !== 0) {
        throw new Error(`zip gagal (exit ${z.status}): ${z.stderr || ''}`.trim());
    } else {
        zip = DIST_ZIP;
    }

    return { built, files, dist: DIST_HUB, zip };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    try {
        const r = build();
        console.log(`arena dibangun: ${r.built.length ? r.built.join(', ') : '(tidak ada)'}`);
        console.log(`jumlah berkas: ${r.files}`);
        console.log(`folder: ${r.dist}`);
        console.log(`zip: ${r.zip ?? '(tidak dibuat)'}`);
    } catch (err) {
        console.error(`gagal: ${err.message}`);
        process.exit(1);
    }
}
