# Backend Google Apps Script — AAS Fisika XII SMAN 78

`Code.gs` adalah penerima webhook arena **AAS Fisika XII** (Kemagnetan, Induksi
Elektromagnetik & Arus AC, Kelas XII, 30 butir soal PAS, KKM 75). Berkas ini
berdiri sendiri: tidak butuh library, tidak butuh `clasp`, dan tidak memakai apa
pun dari HydroArena.

> **Pisahkan dari arena lain.** Gunakan proyek Apps Script dan spreadsheet
> tersendiri untuk AAS Fisika XII. Jangan menempelkan `Code.gs` ini ke
> spreadsheet/webhook HydroArena atau VectorArena, karena struktur kelas (XII A–XII C),
> jumlah soal (30), dan sheet bank soal berbeda sehingga data arena akan tercampur.

## Deploy (sekali saja, ±5 menit)

1. Buka proyek Apps Script yang terikat ke spreadsheet nilai AAS:
   `https://script.google.com/home/projects/<ID_PROYEK_ANDA>/edit`
   (Proyek ini terikat ke spreadsheet tujuan, sehingga `Code.gs` memakai
   `SpreadsheetApp.getActiveSpreadsheet()`.)
2. Hapus isi `Code.gs` bawaan di editor, lalu tempel **seluruh** isi
   `apps-script/Code.gs` dari folder ini. Tekan **Save** (Ctrl/Cmd+S).
3. Pastikan `const SPREADSHEET_ID = "";` tetap kosong di `Code.gs`.
4. **Deploy → New deployment → pilih Web app**.
   - Description: `AAS Fisika XII v1`
   - **Execute as: Me**
   - **Who has access: Anyone** ← harus `Anyone`, bukan "Anyone with Google account",
     supaya siswa tanpa login Google tetap bisa mengirim nilai.
5. Klik **Deploy**, lalu **Authorize access** (pilih akun pemilik spreadsheet →
   Advanced → Go to project → Allow).
6. Salin **Web app URL** yang berakhiran **`/exec`**.
7. Buka `js/config.js` di proyek web, lalu isi:
   - `DEFAULT_WEBHOOK_URL` dengan URL `/exec` tadi.
   - `SPREADSHEET_ID` dengan ID spreadsheet (bagian di antara `/d/` dan `/edit`
     pada URL spreadsheet). Ini **opsional**, hanya dipakai untuk tombol
     "Buka Sheet" di panel guru.
   - **JANGAN bagikan spreadsheet sebagai publik** ("Anyone with link → Viewer").
     Klien siswa membaca hasil lewat webhook `doGet` (tanpa IP). Bila guru
     sengaja membagikan spreadsheet, fallback GVIZ akan berfungsi, tetapi
     kolom **IP** (Identitas_Perangkat) ikut terbaca oleh siapa pun yang memiliki tautan.

> Di `Code.gs`, `SPREADSHEET_ID` hanya diisi bila script **tidak** terikat ke
> spreadsheet. Untuk setup standar, biarkan kosong.

Uji cepat: buka URL `/exec?action=ping` di browser. Respons JSON harus muncul dengan
`"status":"active"`. Kalau yang muncul halaman login Google atau HTML, ulangi
langkah 4 dan pilih **Anyone**.

## Buat sheet bank soal (sekali, dan setiap ingin reset bank)

1. Tutup dan buka lagi spreadsheet agar menu kustom muncul.
2. Pilih menu **AAS Fisika XII SMAN 78 → Buat / Reset Sheet Bank Soal & Kunci (30 Soal)**.
3. Izinkan akses bila diminta. Sheet **`Pertanyaan & Kunci Jawaban`** berisi 30 soal.

Menu ini juga dibuat otomatis saat kiriman pertama masuk, tetapi menjalankannya
sendiri membuat Anda yakin bank soal sudah lengkap sebelum ujian dibuka.

## Yang dibuat otomatis

| Sheet | Isi |
|---|---|
| `XII A` … `XII C` | Satu sheet per kelas, dibuat saat siswa pertama kelas itu mengirim. Kelas di luar XII A–C ditolak (`status: error`) |
| `Pertanyaan & Kunci Jawaban` | 30 soal PAS: No., Kode Soal, Tipe (PG/PGK/B-S/MJ), Topik, Pertanyaan (ringkas), Kunci Jawaban (teks persis rekap naskah), Pembahasan |

Kolom sheet kelas (13):

`No. Absen | Nama Lengkap Siswa | Kelas | Nilai Quiz | Status KKM | Total Skor | Benar | Salah | Nomor Soal Salah | Waktu Pengerjaan | Integritas (Fokus Tab) | Waktu Pengumpulan | Identitas_Perangkat`

Baris otomatis diurutkan berdasarkan nomor absen, dengan warna hijau untuk
TUNTAS dan merah untuk REMEDIAL.

Kolom "Salah" dihitung dari `TOTAL_QUESTIONS (30) − correctCount`. Nilai quiz
dan "Total Skor" berisi nilai yang sama (skala 0–100, satu desimal; tanpa bonus
kecepatan). KKM diterapkan di server dengan `KKM = 75`. Jika jumlah "Nomor Soal Salah" tidak sama dengan `30 − benar`, sel diberi catatan `(tidak konsisten)`. Kolom "Identitas_Perangkat" (IP) hanya dikirim ke pembaca anonim bila permintaan membawa `adminToken` yang valid; selain itu kolom dikosongkan. Kolom "Integritas" memuat
level pelanggaran dan, bila berlaku, `· Kumpul otomatis (batas pelanggaran)` dan
`· Tanpa layar penuh`.

## Jadwal & kontrol guru

Menu **AAS Fisika XII SMAN 78** menyediakan:

- **Jadwal Otomatis**: ujian terbuka hanya Rabu 06:30 s.d. 16:00 WIB. Bila `EXAM_DATE` diisi, hanya pada tanggal itu.
- **Paksa Buka / Tutup Pendaftaran**: mengabaikan jadwal (manual override). Status ini sama untuk pembacaan (`doGet`) dan pengiriman (`doPost`): saat ditutup, kiriman baru tanpa `queuedAt` ditolak.
- **Buka / Kunci Pembahasan**: kunci jawaban dan pembahasan untuk siswa.
- **Pembahasan Otomatis**: terbuka mulai 16:00 WIB pada tanggal `EXAM_DATE` dan seterusnya. Bila `EXAM_DATE` kosong, pembahasan terkunci sampai dibuka manual.
- **🔑 Atur Token Admin**: menyimpan Script Property `ADMIN_TOKEN` (minimal 8 karakter).

### Tanggal pelaksanaan (`EXAM_DATE`)

`const EXAM_DATE = ""` di `Code.gs` (format `YYYY-MM-DD`, tanggal Rabu pelaksanaan PAS, WIB).
Script Property `EXAM_DATE` opsional dan menimpa konstanta ini. Nilai harus sama dengan
`CONFIG.EXAM_DATE` di `js/config.js`.

### Token admin server

Aksi guru yang mengubah server — `setExamConfig` (buka/tutup ujian, pembahasan) dan
`clearAllData` (hapus data siswa) — hanya diterima bila `adminToken` sama dengan Script
Property `ADMIN_TOKEN`. Bila `ADMIN_TOKEN` belum diatur, semua aksi admin ditolak. Atur
lewat menu **🔑 Atur Token Admin**, lalu isi token yang sama di panel guru (tab
*Integrasi & Sandi*). Token di browser hanya disimpan di `sessionStorage` tab itu.

## Kontrak data

### Kirim hasil ujian (POST)

```json
{
  "name": "Nama Siswa",
  "className": "XII A",
  "absen": 1,
  "totalQuestions": 30,
  "correctCount": 30,
  "academicGrade": 100,
  "durationSec": 1350,
  "totalScore": 100,
  "statusKKM": "TUNTAS",
  "tabSwitches": 0,
  "lockdown": "fullscreen",
  "autoSubmitReason": null,
  "ip": "192.168.78.11",
  "timestamp": "03/12/2026 09.15.00",
  "answersJson": { "Q01": { "isCorrect": true }, "Q02": { "isCorrect": false } }
}
```

`answersJson` boleh berupa objek, string JSON, atau array nomor soal salah
(`["Q02","Q03"]`). `className` wajib diisi dan harus `XII A`, `XII B`, atau
`XII C`; kelas lain ditolak. `absen` harus bilangan bulat 1–40 dan `name` 2–60 karakter.
`academicGrade` dan `totalScore` dari klien **diabaikan**: server menghitung ulang
`nilai = benar ÷ 30 × 100` (1 desimal) dari `correctCount` (dibatasi 0–30).
Kiriman di luar jadwal atau saat ujian ditutup guru ditolak (`status: error`), kecuali kiriman tertunda dengan
`queuedAt` (ISO) yang jatuh dalam jendela ujian dan tidak lebih dari 7 hari lalu.
Teks yang diawali `= + - @` dinetralkan dengan prefiks `'`. `autoSubmitReason: "batas-pelanggaran"` menandai
jawaban yang dikumpulkan otomatis setelah 5 pelanggaran; `lockdown:
"tanpa-fullscreen"` menandai sesi tanpa layar penuh (API tidak tersedia).

### Anti-timpa

- Nama + nomor absen yang sama sudah ada → `skipped` (tidak ditimpa).
- Identitas (nama + kelas + absen, ternormalisasi: trim, huruf kecil, spasi ganda menjadi satu) sama → `skipped`.
- Nama yang sama dengan absen berbeda → **diterima** (identitas berbeda).
- IP tidak dipakai sebagai kunci: banyak siswa berbagi satu IP di Wi-Fi sekolah.
  Kunci sekali-kerjakan di aplikasi memakai identitas yang sama dengan Code.gs (`identityKey_` ↔ `State.identityKeyFor`).

## Uji otomatis

Dari root proyek:

```bash
node apps-script/test-code-gs.cjs
```

Tes ini memeriksa sintaks, `TOTAL_QUESTIONS === 30`, `KKM === 75`,
`CLASSES` = XII A–C, tidak ada sisa teks "HydroArena", "Fluida", "bonus", atau
"Jumat", jadwal Rabu 06:30–16:00 WIB dengan `EXAM_DATE` kosong dan terisi
(pembahasan mengikuti tanggal itu), kiriman di luar jadwal dan kiriman tertunda,
penghitungan ulang & clamp nilai, netralisasi rumus, validasi absen/nama, token admin
(`setExamConfig`/`clearAllData`, doPost & doGet), kesamaan kunci identitas dengan
`js/state.js`,
isi `<pre id="apps-script-code">` di `index.html` sama dengan `Code.gs`, bank
berisi 30 entri Q01–Q30 dengan tipe dan kunci yang sama dengan tabel rekap
naskah, serta jalur `doPost` dasar (kelas ditolak, skor = nilai, label integritas).
Bila `js/data/questions.js` sudah memakai skema baru (field `type`), kunci di
sana juga dibandingkan. Exit code 1 berarti ada pemeriksaan yang gagal.
