# Deploy Hub arena.fisikaseru.com

Panduan ini menjelaskan cara menerbitkan hub `arena.fisikaseru.com` di hosting Hostinger (hPanel).
Hub memuat halaman depan di `/`, AAS Fisika XII di `/aas-fisika-xii/`, dan slot AAS Fisika XI di
`/aas-fisika-xi/` yang aktif otomatis begitu folder `AASFisikaXI/` ada.

## 1. Arsitektur dan struktur URL

| URL | Isi | Sumber |
|---|---|---|
| `https://arena.fisikaseru.com/` | Halaman hub | `arena-hub/index.html` |
| `https://arena.fisikaseru.com/aas-fisika-xii/` | AAS Fisika XII | `AASFisikaXII/` (hanya berkas runtime) |
| `https://arena.fisikaseru.com/aas-fisika-xi/` | AAS Fisika XI (belum aktif) | `AASFisikaXI/` (belum ada) |

Berkas yang ikut diunggah untuk tiap arena hanya `index.html`, `pemulihan.html`, `css/`, `js/`, dan `assets/`.
Folder `apps-script/`, `docs/`, `scripts/`, `package.json`, dan `README.md` tidak ikut.

Repo GitHub Pages (`farrelfz/ArenaFisikaseru`) tidak memuat build ini. Versi `AASFisikaXII/` di GitHub Pages
hanya mengalihkan ke `https://arena.fisikaseru.com/aas-fisika-xii/`.

## 2. Build bundle

Dari root repo:

```bash
node scripts/build-arena-hub.mjs
```

Hasilnya:
- `dist/arena-hub/`: isi bundle (folder sementara, tidak perlu diunggah).
- `dist/arena-hub.zip`: berkas yang diunggah ke hPanel. Isi zip langsung di root, termasuk `.htaccess`.

Bila tertulis `lewati aas-fisika-xi: folder AASFisikaXI/ belum ada`, itu normal selama arena XI belum dibuat.

Uji bundle:

```bash
node scripts/test-arena-hub.mjs
```

## 3. Siapkan subdomain di hPanel

1. Buka **Websites** → pilih **fisikaseru.com** → **Domains** → **Subdomains**.
2. Cek folder untuk subdomain `arena`.

**Peringatan:** bila folder subdomain adalah `public_html/arena`, folder itu juga membuat
`fisikaseru.com/arena` dijawab CDN dengan 301 ke `/arena/`. Ini bentrok dengan route `/arena` pada aplikasi
Next.js FisikaSeru (lihat bagian redirect loop di `Pribadi/FisikaSeru/docs/DEPLOY-HOSTINGER.md`).

Rekomendasi:
1. Hapus subdomain `arena`.
2. Buat ulang subdomain `arena` dengan folder kustom `public_html/arena-hub`.
3. Hapus folder `public_html/arena` yang lama.

## 4. Unggah bundle

1. Buka **File Manager** dan masuk ke folder subdomain (`public_html/arena-hub`).
2. Hapus berkas parkir (`index.php` atau `default.php`) bila ada.
3. Unggah `dist/arena-hub.zip`.
4. Klik kanan zip → **Extract** di folder yang sama.
5. Aktifkan tampilan berkas tersembunyi, lalu pastikan `.htaccess` ada di folder subdomain.
6. Hapus `arena-hub.zip` dari server setelah ekstraksi berhasil.

## 5. SSL

1. Aktifkan SSL untuk subdomain `arena`.
2. Aktifkan **Force HTTPS** di hPanel.

HSTS dari fisikaseru.com memakai `includeSubDomains`, jadi subdomain wajib punya SSL yang valid.
Jangan menambahkan aturan redirect HTTPS ke `.htaccess`: di belakang CDN Hostinger aturan itu berisiko loop.

## 6. Purge CDN

Setelah unggah atau ekstraksi ulang, lakukan purge CDN dari hPanel agar berkas lama tidak tersaji.

## 7. Verifikasi

Jalankan dari terminal:

```bash
curl -sI https://arena.fisikaseru.com/ | head -20
curl -sI https://arena.fisikaseru.com/aas-fisika-xii/ | head -20
curl -s https://arena.fisikaseru.com/aas-fisika-xii/js/config.js | grep DEFAULT_WEBHOOK_URL
```

Harapan:
- Kedua `curl -sI` mengembalikan `200` dan tidak ada header `x-powered-by: PHP`.
- `grep` menampilkan baris `DEFAULT_WEBHOOK_URL`.

Lalu buka `https://arena.fisikaseru.com/aas-fisika-xii/` di HP, dan kirim satu data uji ke Spreadsheet.

## 8. Urutan wajib

1. Situs Hostinger harus hidup dan lolos verifikasi di bagian 7 **dulu**.
2. Baru lakukan commit dan push repo.

Push ke `main` mengaktifkan pengalihan dari github.io ke `arena.fisikaseru.com`. Jika push dilakukan
sebelum situs hidup, pengguna yang membuka alamat lama akan mendapat halaman kosong atau 404.

## 9. Catatan data

- Jawaban yang tersimpan di localStorage terikat pada origin. Data di `farrelfz.github.io` tidak terbaca dari
  `arena.fisikaseru.com`, dan sebaliknya.
- Jawaban yang tertinggal di perangkat dari masa github.io hanya bisa dipulihkan lewat
  `https://farrelfz.github.io/ArenaFisikaseru/AASFisikaXII/pemulihan.html`.

## 10. Menambah AAS Fisika XI

1. Buat folder `AASFisikaXI/` dengan struktur yang sama seperti `AASFisikaXII/`: `index.html`, `pemulihan.html`,
   `css/`, `js/`, dan `assets/`.
2. Di `arena-hub/index.html`, ubah kartu AAS Fisika XI dari `<div>` menjadi tautan `<a>` yang menunjuk ke
   `aas-fisika-xi/`. Ikuti komentar di dalam berkas itu. Ubah status menjadi "Aktif" dan hapus teks "Materi menyusul".
3. Jalankan `node scripts/build-arena-hub.mjs` lalu `node scripts/test-arena-hub.mjs`.
4. Unggah ulang `dist/arena-hub.zip` dan timpa berkas yang ada.
5. Lakukan purge CDN, lalu verifikasi `curl -sI https://arena.fisikaseru.com/aas-fisika-xi/`.

## 11. Rollback

Unggah zip versi sebelumnya (hasil build lama) dan ekstrak dengan menimpa berkas. Lakukan purge CDN.

## 12. Konflik dengan FisikaSeru

Jangan aktifkan `NEXT_PUBLIC_SUBDOMAINS_ENABLED` di proyek FisikaSeru selama `arena.fisikaseru.com`
dipakai oleh hub ini. Jika diaktifkan, proxy FisikaSeru akan mengalihkan `fisikaseru.com/arena` ke subdomain ini.
