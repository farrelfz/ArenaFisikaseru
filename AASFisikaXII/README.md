# AAS Fisika XII — Portal Evaluasi & Arena Kompetisi Fisika Kemagnetan, Induksi Elektromagnetik & Arus Bolak-Balik SMAN 78 Jakarta

<div align="center">

![AAS Fisika XII Logo](assets/logo.svg)

### **Arena Evaluasi Pembelajaran Kompetitif Fisika Kemagnetan, Induksi Elektromagnetik & Arus Bolak-Balik (Statis & Dinamis)**
**SMAN 78 Jakarta • Kelas XII MIPA / Kurikulum Merdeka**

[![Live Demo](https://img.shields.io/badge/demo-online_live-059669?style=for-the-badge&logo=githubpages&logoColor=white)](https://farrelfz.github.io/ArenaFisikaseru/AASFisikaXII/)
[![Repository](https://img.shields.io/badge/github-farrelfz%2FArenaFisikaseru-1e40af?style=for-the-badge&logo=github)](https://github.com/farrelfz/ArenaFisikaseru/tree/main/AASFisikaXII)
[![Kelas](https://img.shields.io/badge/kelas-XII%20A%E2%80%93C-3b82f6?style=for-the-badge)](#)
[![Soal](https://img.shields.io/badge/bank_soal-30_butir_terkurasi-0284c7?style=for-the-badge)](#)
[![Waktu](https://img.shields.io/badge/alokasi_waktu-90_menit-d97706?style=for-the-badge&logo=clock)](#)
[![Nilai Maksimal](https://img.shields.io/badge/nilai_maksimal-100-7c3aed?style=for-the-badge)](#)
[![Lisensi](https://img.shields.io/badge/lisensi-MIT-475569?style=for-the-badge)](#lisensi)

🌐 **Akses Situs Resmi Siswa:** [https://farrelfz.github.io/ArenaFisikaseru/AASFisikaXII/](https://farrelfz.github.io/ArenaFisikaseru/AASFisikaXII/)

</div>

---

## 📌 Ringkasan Eksekutif

**AAS Fisika XII** adalah platform evaluasi digital interaktif (*single-page application*) yang dibangun khusus untuk mengukur capaian pembelajaran fisika materi **Kemagnetan, Induksi Elektromagnetik & Arus Bolak-Balik** siswa Kelas XII SMAN 78 Jakarta.

Platform ini mengintegrasikan:
1. **Bank Soal Terkurasi 30 Butir:** Disusun proporsional menurut kurva kesulitan standar SNBT/UTBK dilengkapi diagram teknis SVG beresolusi tinggi tanpa tumpang tindih teks serta tipografi ilmiah standar (`<sub>` dan `<sup>`).
2. **Pengacakan Ganda (*Dual Randomization*):** Nomor butir soal diacak dengan algoritma *Fisher-Yates* dan urutan pilihan opsi jawaban (A–E) pada butir PG diacak per sesi siswa (butir PGK, B-S, dan MJ tetap urutannya), menjamin integritas evaluasi bebas contek.
3. **Penilaian Murni 0–100:** Nilai = jumlah benar ÷ 30 × 100 (tanpa bonus kecepatan). Dilengkapi *Podium Kehormatan 3 Besar*, *10 Terbaik Satu Angkatan (Top 10 Hall of Fame)*, *Piala Rombel Antar-Kelas (XII A–XII C)*, dan *Tier Gelar Tokoh Fisika*.
4. **Siklus Hidup Ujian Cerdas (*Smart Lifecycle*):**
   - **Sebelum Ujian Dibuka (Jadwal: Rabu 06:30–16:00 WIB):** Menampilkan panel kisi-kisi materi, indikator soal, konstanta standar, dan panduan belajar mandiri siswa.
   - **Saat Ujian Dibuka (Rabu 06:30–16:00 WIB):** Pendaftaran aktif dan pengerjaan lembar soal berlangsung dengan lockdown dan pemantauan integritas.
   - **Setelah Ujian Ditutup (Pembahasan mulai 16:00 WIB pada tanggal pelaksanaan `EXAM_DATE`):** Tab ujian otomatis disembunyikan, siswa dapat meninjau pembahasan dan klasemen akhir dengan filter per-rombel.
5. **Perlindungan Data Berbasis Identitas (*Anti-Overwrite*):** Mencegah duplikasi nama siswa, nomor absen ganda di rombel yang sama, serta pengiriman ganda dari identitas yang sama via *Google Apps Script Mutex LockService*. IP sekolah yang sama (NAT) tidak menolak siswa lain.
6. **Keamanan & Privasi Maksimal:** Tautan spreadsheet hanya tersedia di Panel Guru (tidak dapat diakses murid), modal konfirmasi tanpa penyebutan IP murid, dan akses Panel Guru tersembunyi aman lewat *3x klik logo* atau parameter `?admin=1`.

---

## 🏛️ Arsitektur Sistem

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                          KLIEN SISWA (WEB BROWSER)                           │
│  ┌───────────────────────┐  ┌───────────────────────┐  ┌──────────────────┐  │
│  │   Lobby & Kisi-Kisi   │  │   Lembar Ujian (30 Q) │  │  Klasemen & Tier │  │
│  │  (Sebelum Ujian Buka) │  │   (Timer 90m + Anti)  │  │   (Hasil Akhir)  │  │
│  └───────────┬───────────┘  └───────────┬───────────┘  └──────────────────┘  │
└──────────────┼──────────────────────────┼────────────────────────────────────┘
               │                          │
               ▼                          ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                      CENTRAL STATE & INTEGRITY RUNNER                        │
│  - Dual Shuffling (Nomor Butir & Opsi Jawaban PG via Fisher-Yates)           │
│  - 5 Klasifikasi Fokus Tab (Page Visibility API)                             │
│  - Kunci Identitas (Nama + Kelas + Absen; Sekali-Kerjakan per Siswa)         │
│  - Penilaian Murni: Nilai = Benar ÷ 30 × 100 (Maks 100) | KKM: 75.0 (23 Benar)│
│  - Lockdown: Layar Penuh Wajib, Batas 5 Pelanggaran = Kumpul Otomatis        │
└──────────────────────────────────┬───────────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                 GOOGLE APPS SCRIPT WEB APP (WEBHOOK ENGINE)                  │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ 1. Mutex LockService (Blokir Double-Click / Race Condition)             │  │
│  │ 2. Cek Identitas Ganda (Nama + Kelas + Absen, Ternormalisasi)          │  │
│  │ 3. Nama Sama + Absen Beda Diterima (identitas berbeda)                 │  │
│  │ 4. IP Tidak Dipakai sebagai Kunci (IP sekolah bersama)                 │  │
│  │ 5. Auto-Formatting: Header Navy, Pewarnaan KKM Hijau/Merah             │  │
│  │ 6. Auto-Sorting: Ascending Nomor Absen & Auto-Resize Kolom             │  │
│  │ 7. Penyimpanan Terpisah: 1 Kelas 1 Sheet (XII A–C) + Bank Soal         │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────┬───────────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                    GOOGLE SPREADSHEET (DATABASE SEKOLAH)                     │
│  [XII A] │ [XII B] │ [XII C] │ [Pertanyaan & Kunci Jawaban]                    │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 🎯 Cakupan Materi (30 Butir Soal)

Materi evaluasi berakar pada silabus Fisika Kelas XII SMAN 78 Jakarta, dengan empat topik utama:

| No | Topik / Pokok Bahasan | Cakupan |
|:--:|:---|:---|
| **1** | **Kemagnetan** | Medan magnet toroida dan solenoida ideal, gaya Lorentz pada kawat berarus. |
| **2** | **Induksi Elektromagnetik** | GGL induksi, Hukum Lenz, dan grafik fluks magnetik terhadap waktu (Φ–t). |
| **3** | **Generator & Motor Listrik** | Prinsip generator AC (cincin luncur), fungsi komutator pada motor DC, bentuk gelombang keluaran. |
| **4** | **Arus Bolak-Balik (AC)** | Rangkaian R, L, C, impedansi, faktor daya, fasor tegangan, dan resonansi RLC. |

Jumlah butir per topik dan tipe soal (PG, PGK, B-S, MJ) mengikuti naskah PAS final dan dirinci pada langkah berikutnya.

---

## 🏆 Skema Penilaian (Nilai Murni 0–100)

Penilaian hanya berdasarkan ketepatan jawaban. **Tidak ada bonus kecepatan**; durasi pengerjaan tidak memengaruhi nilai maupun peringkat.

$$\text{Nilai} = \frac{\text{Jumlah Benar}}{30} \times 100 \qquad \text{(maks. } \mathbf{100}\text{, satu desimal)}$$

* **Total Skor = Nilai.** Kolom "Total Skor" di spreadsheet berisi nilai yang sama (0–100).
* **Standar KKM SMAN 78:** Nilai $\mathbf{\ge 75.0}$ (setara minimal **23 butir benar** dari 30 butir soal; 22 benar = 73,3 remedial).
* **Peringkat klasemen:** nilai tertinggi lebih dulu; nilai seri mendapat peringkat sama dan diurutkan nama (A→Z).
* **Batas waktu:** 90 menit. Waktu habis = jawaban dikumpulkan otomatis.

### 🎖️ Tingkatan Gelar (*Tier Tokoh Besar Fisika*)
Gelar kehormatan disematkan otomatis pada profil hasil dan tabel klasemen:
* ⚡ **EINSTEIN** (Nilai $95 - 100$) — Badge Ungu / Violet Glowing (Kontribusi fundamental relativitas yang mengubah paradigma fisika modern).
* 🌊 **NEWTON** (Nilai $85 - 94$) — Badge Hijau Zamrud (Hukum gerak dan gravitasi universal yang menjadi fondasi mekanika klasik).
* 🌀 **MAXWELL** (Nilai $75 - 84$, Lolos KKM) — Badge Biru Laut (Penyatuan listrik dan magnet menjadi teori elektromagnetik tuntas KKM).
* ⏳ **GALILEO** (Nilai $60 - 74$) — Badge Amber / Kuning (Pelopor metode ilmiah dan kinematika gerak menuju ambang batas KKM).
* 💧 **ARCHIMEDES** (Nilai $< 60$) — Badge Abu-abu (Prinsip dasar dengan dominasi konsep dasar).

### 🛡️ 5 Klasifikasi Integritas Pengerjaan (*Integrity Levels*)
Sistem mencatat perpindahan jendela (*tab switches*) via Page Visibility API:
* **Level 1 (0x Pindah Tab):** `🛡️ JUJUR (0x)` — Integritas Purna (fokus 100% tanpa deviasi).
* **Level 2 (1x Pindah Tab):** `⚠️ KECURANGAN RINGAN (1x)` — Toleransi Ringan (fluktuasi kecil).
* **Level 3 (2x Pindah Tab):** `⚠️ TERINDIKASI KECURANGAN (2x)` — Waspada (indikasi pelanggaran mulai terdeteksi).
* **Level 4 (3–4x Pindah Tab):** `🚨 CURANG BERAT (3–4x)` — Peringatan Keras (pelanggaran integritas tinggi).
* **Level 5 (≥5x Pindah Tab):** `⛔ CURANG EKSTREM (≥5x)` — Pelanggaran Berat (integritas pengerjaan terputus).

### 🏆 Gamifikasi & Papan Klasemen
* **Podium Kehormatan 3 Besar:** Menampilkan 3 kartu juara berjenjang (🥇 Juara 1 Emas di tengah bermahkota, 🥈 Juara 2 Perak, 🥉 Juara 3 Perunggu).
* **10 Terbaik Satu Angkatan (Top 10 Hall of Fame):** Papan galeri 10 kartu elit peraih nilai tertinggi lintas seluruh rombel XII A – XII C.
* **Piala Rombel Antar-Kelas:** Peringkat komparatif rata-rata nilai dan tingkat kelulusan 3 rombel (XII A – XII C).
* **Daftar Peringkat Lengkap Seluruh Siswa:** Menampilkan seluruh nama murid tanpa batas kuota 10 orang, dilengkapi filter tombol cepat per-kelas dan pencarian instan.

---

## 🔄 Alur Cerdas Sesi Ujian (*Lifecycle Management*)

| Status Sesi | Jadwal & Kondisi | Akses Kunci Jawaban & Pembahasan | Tampilan Sisi Murid |
|---|---|---|---|
| **Sebelum Ujian Buka** | Sebelum Rabu 06:30 WIB | Belum Tersedia | **Panel Kisi-Kisi Soal & Panduan Belajar Mandiri**: 4 kartu materi pokok, rumus kunci, tabel konstanta standar fisika, tips sukses ujian, dan tombol pendaftaran terkunci. |
| **Saat Ujian Berlangsung** | Rabu 06:30 s.d. 16:00 WIB | **DIKUNCI OTOMATIS** *(Cegah Bocoran)* | **Lembar Ujian Aktif**: Pengerjaan 30 butir soal, timer 90 menit, lockdown layar penuh dan pemantau integritas. Setelah submit siswa hanya melihat nilai akhir tanpa kunci jawaban. |
| **Setelah Ujian Ditutup** | Mulai 16:00 WIB pada tanggal pelaksanaan (`EXAM_DATE`) dan seterusnya; bila `EXAM_DATE` kosong, terkunci sampai dibuka guru | **DIBUKA OTOMATIS** (bila `EXAM_DATE` diisi) | **Klasemen Akhir & Pembahasan Terbuka**: Tab ujian tertutup otomatis, siswa dapat meninjau lembar pembahasan lengkap (soal, jawaban siswa, kunci benar, dan penjelasan konsep ilmiah). |

---

## 🔒 Keamanan, Privasi, & Akses Panel Guru

### 🛡️ Keamanan Ujian (Lockdown)

**Layar penuh wajib.** Tombol "Mulai" meminta layar penuh. Bila browser mendukung Fullscreen API dan permintaan ditolak, ujian tidak dimulai. Bila API tidak tersedia (mis. iOS Safari), ujian tetap berjalan tanpa layar penuh dan sesi dicatat `tanpa-fullscreen`.

**Proteksi yang aktif selama ujian:**
- **Keluar layar penuh** = satu pelanggaran dan overlay pemblokir yang menutupi soal sampai siswa kembali ke layar penuh.
- **Pindah tab / minimize** = satu pelanggaran dan soal disamarkan (blur). Kehilangan fokus jendela (mis. split-screen) hanya menyamarkan soal, tidak dihitung.
- **Muat ulang / refresh** saat ujian = satu pelanggaran (sesi dipulihkan dari perangkat).
- **Salin, potong, tempel, dan klik kanan** diblokir dan dihitung sebagai pelanggaran. Seleksi teks dan seret soal dimatikan.
- **Cetak (Ctrl+P / beforeprint)** diblokir dan dihitung. **PrintScreen** dihitung sebagai pelanggaran.
- **Pintasan** Ctrl+S, Ctrl+U, Ctrl+A, F12, Ctrl+Shift+I/J/C diblokir dan dihitung sebagai pelanggaran.
- **Watermark identitas** (nama • kelas • absen) tampil di panel soal.
- **Kunci jawaban** tidak ada di objek soal sesi aktif (hanya token terenkode).

**Batas pelanggaran:** pada pelanggaran ke-3 siswa mendapat peringatan sisa kesempatan. Pada pelanggaran ke-5 jawaban **dikumpulkan otomatis** (tanpa konfirmasi) dengan penanda `Kumpul otomatis (batas pelanggaran)` di kolom Integritas spreadsheet.

**Kunci sekali-kerjakan** berdasarkan identitas (nama + kelas + absen), bukan IP. Siswa lain di jaringan sekolah yang sama tetap bisa ujian.

**Batas jujur (yang TIDAK bisa dijamin aplikasi web):**
- Aplikasi web **tidak bisa memblokir aplikasi lain** di gawai (mis. chat, kamera, AI di aplikasi terpisah).
- Aplikasi web **tidak bisa mencegah tangkapan layar ponsel** (tombol fisik) atau kamera pihak ketiga.
- Aplikasi web **tidak bisa mencegah perangkat kedua** (ponsel lain, kalkulator pintar, buku, atau bantuan orang lain).
- Pengawasan ruang ujian oleh guru tetap diperlukan. Lockdown ini mengurangi, bukan menghilangkan, peluang kecurangan.

1. **Privasi Siswa Terlindungi:**
   - Tidak ada alamat IP siswa yang ditampilkan pada modal konfirmasi pengumpulan ujian.
   - Tidak ada link Google Spreadsheet publik yang bisa diakses oleh murid.
2. **Akses Tersembunyi Administrator Guru:**
   - Tombol *Login Guru* dan tab *Panel Guru* tidak tampak pada navigasi siswa biasa.
   - **Metode Buka Akses Guru:**
     - **Metode 1 (Easter Egg):** Klik **Logo AAS Fisika XII** di sudut kiri atas navbar sebanyak **3 kali berturut-turut**.
     - **Metode 2 (URL Parameter):** Buka URL dengan menambahkan `?admin=1` (misal: `https://farrelfz.github.io/ArenaFisikaseru/AASFisikaXII/?admin=1`).
   - Masukkan PIN Guru resmi untuk mengelola status ujian, membuka kunci siswa tertentu (nama + kelas + absen), atau mengekspor rekapitulasi nilai. Aksi yang mengubah status ujian di Spreadsheet (buka/tutup, pembahasan) dan hapus data juga memerlukan **Token Admin Server** (tab *Integrasi & Sandi*).

**Batas keamanan di sisi klien (dibaca jujur):**
- Kunci jawaban dan pembahasan terbaca di `js/data/questions.js` (sumber publik). Token `_v` pada soal hanya base64, bukan enkripsi.
- `localStorage` dan lapisan blur/overlay dapat dimanipulasi lewat DevTools. Pelanggaran tetap dicatat dari sesi, tetapi pemeriksaan di klien dapat dilewati oleh siswa yang paham teknis.
- PIN guru bawaan (`DEFAULT_TEACHER_PIN`) ada di klien: **wajib diganti** sebelum digunakan.
- Jadwal di klien bergantung jam perangkat. Server (Apps Script) menolak kiriman di luar jadwal (atau saat ujian ditutup guru), kecuali kiriman tertunda yang `queuedAt`-nya jatuh dalam jendela ujian (maks. 7 hari).
- Server **menghitung ulang nilai** dari `correctCount` (nilai dan `totalScore` dari klien diabaikan), tetapi `correctCount` dan `queuedAt` sendiri berasal dari klien. Pengirim yang paham teknis bisa memalsukan keduanya, sehingga server tidak menjamin kebenaran nilai.
- Tanpa login siswa, identitas (nama + kelas + absen) hanya dicek sebagai kunci unik: siapa pun yang mengirim lebih dulu dengan identitas itu dapat "mengklaim" nama tersebut.
- Guru tetap harus memeriksa kewajaran data (durasi pengerjaan, catatan integritas, pola jawaban) sebelum menetapkan nilai.
- Alamat IP siswa **tidak lagi dibuka lewat GET publik** (webhook): kolom IP hanya terkirim bila permintaan membawa token admin yang valid.

---

## 🚀 Panduan Deployment & Sinkronisasi Spreadsheet

### 1. Sinkronisasi Google Apps Script
1. Buka Google Spreadsheet rekapitulasi sekolah Anda.
2. Pilih menu **Ekstensi (Extensions)** ➔ **Apps Script**.
3. Salin dan tempel kode dari berkas `apps-script/Code.gs` (container-bound; panduan lengkap di `apps-script/README.md`).
4. Biarkan `const SPREADSHEET_ID = ""` kosong di `Code.gs` (script terikat ke spreadsheet dan memakai `getActiveSpreadsheet()`).
5. Jalankan fungsi `manualInitQuestionBank` sekali dari editor untuk memvalidasi sheet *Pertanyaan & Kunci Jawaban*.
6. Klik **Terapkan (Deploy)** ➔ **Kelola Penerapan (Manage Deployments)** ➔ Pilih tipe *Aplikasi Web (Web App)* ➔ Akses: *Siapa saja (Anyone)* ➔ **Deploy**.
7. Atur token admin: di Spreadsheet pilih menu **AAS Fisika XII SMAN 78 ➔ 🔑 Atur Token Admin** (minimal 8 karakter). Token yang sama wajib diisi di panel guru (tab *Integrasi & Sandi*) untuk aksi buka/tutup ujian dan hapus data. Tanpa token ini, aksi admin ditolak.
8. Tetapkan tanggal pelaksanaan PAS: isi `EXAM_DATE` di `apps-script/Code.gs` dan `CONFIG.EXAM_DATE` di `js/config.js` (format `YYYY-MM-DD`, tanggal Rabu). Bila kosong, ujian buka setiap Rabu 06:30–16:00 WIB dan pembahasan terkunci sampai dibuka guru.
9. Salin URL Web App yang berakhiran `/exec` dan pasang di `DEFAULT_WEBHOOK_URL` pada berkas `js/config.js`. Klien siswa membaca hasil lewat webhook ini. **Jangan bagikan spreadsheet sebagai publik.** `SPREADSHEET_ID` di `js/config.js` bersifat opsional, hanya untuk tombol "Buka Sheet" di Panel Guru. Fallback GVIZ baru berfungsi bila guru sengaja membagikan spreadsheet, dan pada kondisi itu kolom IP (Identitas_Perangkat) ikut terbaca oleh siapa pun yang memiliki tautan.

### 2. Hosting di GitHub Pages
Repositori ini dikonfigurasi untuk auto-deploy melalui GitHub Pages:
1. Masuk ke **Settings** ➔ **Pages** pada repositori GitHub.
2. Pilih Source: **Deploy from a branch** ➔ Branch: **`main`** / Folder: **`/ (root)`**.
3. Dalam hitungan detik, portal akan aktif pada: `https://<username>.github.io/<repository>/`.

---

## 📁 Struktur Berkas Repositori

```
AASFisikaXII/
├── index.html                   # Shell antarmuka pengguna (Single-Page Application)
├── css/
│   └── style.css                # Komponen tema akademik, podium esports, tier badge
├── js/
│   ├── config.js                # Konfigurasi terpusat (durasi 90m, nilai 0–100, jadwal, lockdown, KKM)
│   ├── state.js                 # Central state, sanitasi data lama, dan persistensi storage
│   ├── app.js                   # Main router, bootstrap, siklus buka/tutup ujian
│   ├── data/
│   │   ├── questions.js         # Bank 30 butir soal terkurasi (PG, PGK, B-S, MJ; format sub & sup)
│   │   └── diagrams.js          # 1 diagram vektor SVG (grafik Φ–t soal 10)
│   ├── modules/
│   │   ├── exam.js              # Controller ujian, pengacakan ganda, timer, lockdown & anti-cheat
│   │   ├── leaderboard.js       # Klasemen, podium 3 besar, piala rombel, analisis butir
│   │   ├── teacherAdmin.js      # Gerbang PIN guru tersembunyi, kontrol status, ekspor CSV
│   │   └── spreadsheet.js       # Sinkronisasi dua arah Google Sheets API & Webhook
│   └── utils/
│       └── helpers.js           # Formatter angka/waktu, toast notification, jadwal Rabu
├── assets/
│   └── logo.svg                 # Identitas vektor resmi & favicon AAS Fisika XII SMAN 78
├── scripts/
│   ├── verify-questions.js      # Verifikasi 30 butir, tipe, dan kunci terhadap rekap naskah
│   ├── test_simulations.js      # Uji simulasi alur siswa
│   └── simulate_students.js     # Simulasi skor siswa lokal (tanpa AI / jaringan)
├── apps-script/
│   ├── Code.gs                  # Backend Apps Script container-bound (Webhook & Mutex LockService)
│   ├── README.md                # Panduan deploy Apps Script
│   └── test-code-gs.cjs         # Uji sintaks & kunci Code.gs
└── README.md                    # Dokumentasi teknis & operasional resmi
```

---

## ♿ Aksesibilitas & Standar Teknis

* **WCAG 2.2 Level AA:** Seluruh elemen teks dan badge memiliki rasio kontras warna tinggi ($\ge 4,5:1$) yang nyaman dibaca pada layar proyektor kelas maupun layar ponsel.
* **Operasional Papan Tik Penuh:** Seluruh alur ujian dan navigasi soal dapat dioperasikan penuh via keyboard tanpa ketergantungan mouse/touchscreen.
* **Motion Sensitivity:** Mendukung preferensi `prefers-reduced-motion` untuk kenyamanan visual siswa.
* **Vanilla Zero-Dependency:** Dibangun menggunakan HTML5, Tailwind CSS CDN, dan JavaScript murni tanpa bundler kompleks sehingga waktu muat halaman instan (<1 detik).

---

## 📄 Lisensi & Hak Cipta

Proyek ini dilisensikan di bawah [MIT License](LICENSE).

Dikembangkan untuk mendukung kemajuan pembelajaran sains dan digitalisasi asesmen di **SMAN 78 Jakarta**. Materi soal, diagram vektor teknis SVG, dan rubrik penilaian disusun selaras dengan standar capaian pembelajaran Fisika Kurikulum Merdeka.
