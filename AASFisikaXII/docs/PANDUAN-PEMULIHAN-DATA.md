# Panduan Pemulihan Data Murid yang Tidak Masuk Spreadsheet

**Masalah:** Ada murid yang sudah submit di AAS Fisika XII, tetapi nilainya tidak muncul di Google Spreadsheet.

**Sifat perbaikan:** Hanya **MENAMBAH** data baru. Data lama **tidak akan terhapus** dan **tidak akan tertimpa**.

---

## Ringkasan Alur

1. **Deploy ulang** Google Apps Script (WAJIB, sekali saja).
2. **Murid membuka halaman pemulihan** sekali → data terkirim otomatis (tanpa mengulang ujian).

---

## BAGIAN A — Deploy Ulang Google Apps Script (WAJIB)

> Deploy hanya mengganti **kode penerima data**. Data di Spreadsheet tetap utuh 100%.

### Langkah 1: Buka Editor Apps Script
1. Buka Google Spreadsheet nilai Anda.
2. Menu **Ekstensi → Apps Script**.
3. Akan terbuka sebuah tab editor kode.

### Langkah 2: Ganti Kode
1. Di panel kiri, klik file `Code.gs` (nama bisa berbeda, tapi biasanya satu-satunya file kode).
2. **Pilih semua** isi editor (Ctrl+A), lalu **hapus**.
3. Buka file `apps-script/Code.gs` dari proyek ini, lalu **salin seluruh isinya**.
4. **Tempel (paste)** ke editor Apps Script.
5. Tekan **Ctrl+S** (simpan). Jika diminta nama, biarkan default.

### Langkah 3: Deploy Versi Baru
1. Klik tombol **Deploy** (kanan atas) → **Manage deployments**.
2. Pada deployment yang aktif, klik ikon **Pensil (Edit)**.
3. Pada bagian **Version**, pilih **New version**.
4. Klik **Deploy**.
5. Selesai. URL webhook (`.../exec`) **tetap sama**, jadi tidak perlu mengubah apa pun di aplikasi.

> **Penting:** Jangan klik "New deployment". Cukup **Edit** pada deployment lama lalu pilih **New version**, agar URL `/exec` tidak berubah.

### Cara Cek Berhasil
- Buka URL webhook di browser → harus muncul JSON `"status":"active"`.
- Atau: submit 1 data uji dari HP → cek baris baru muncul di Spreadsheet.

---

## BAGIAN B — Murid Mengirim Ulang (Tanpa Mengulang Ujian)

Data jawaban murid tersimpan di perangkat (HP/laptop) masing-masing. Halaman `pemulihan.html` akan mengirimkannya ulang secara otomatis.

### Untuk Murid (cukup 1 langkah)
1. Buka tautan halaman pemulihan di **perangkat yang sama** saat mengerjakan ujian:
   ```
   https://<alamat-website-anda>/AASFisikaXII/pemulihan.html
   ```
2. Tunggu beberapa detik. Halaman akan otomatis:
   - Menampilkan data yang ditemukan (nama, kelas, absen, nilai).
   - Mengirim ulang ke Spreadsheet.
   - Menampilkan centang **"Data Berhasil Dikirim!"**.
3. Selesai. **Tidak perlu mengerjakan ulang soal.**

> Jika muncul tombol **"Kirim Ulang Sekarang"** atau **"Coba Lagi"**, cukup tekan sekali.

### Untuk Guru (memeriksa)
1. Buka kembali Spreadsheet.
2. Cek tab kelas murid tersebut.
3. Baris murid akan **ditambahkan** di urutan sesuai No. Absen.

---

## BAGIAN C — Pengiriman Otomatis (Cadangan)

Selain halaman pemulihan, aplikasi utama sudah dilengkapi **antrean otomatis**:

- Saat murid membuka `index.html` (situs AAS Fisika XII utama), data yang tertinggal **otomatis dikirim ulang** di latar belakang.
- Pengiriman diulang hingga **5 kali** dengan jeda bertambah, dan disimpan di perangkat bila masih gagal.
- Pengiriman ulang juga berjalan saat aplikasi terbuka dalam kondisi idle (polling tiap 12 detik).

---

## Yang TIDAK Perlu Dilakukan

- ❌ Tidak perlu menghapus data di Spreadsheet.
- ❌ Tidak perlu membuat deployment baru.
- ❌ Tidak perlu murid mengerjakan ulang soal (selama perangkat yang sama masih menyimpan data).

## Catatan Penting

- Data hanya bisa dipulihkan dari **perangkat yang sama** saat ujian dikerjakan.
- Jika murid sudah **menghapus data peramban / reset HP**, data lokal tidak dapat dipulihkan — murid **harus** mengerjakan ulang.
- **1 kelas = 1 tab Spreadsheet.** Sistem menolak duplikat **nama + nomor absen** yang sama di kelas yang sama, tetapi **mengizinkan murid berbeda** di jaringan/IP yang sama.

---

## Troubleshooting

| Gejala | Solusi |
|---|---|
| Halaman pemulihan bilang "Tidak Ada Data Tertinggal" | Perangkat berbeda, atau data peramban sudah dihapus. |
| Muncul "Belum Berhasil Mengirim" | Cek internet, lalu tekan "Coba Lagi". |
| Data sudah dikirim tapi tidak muncul di Spreadsheet | Pastikan **Bagian A (deploy ulang)** sudah dilakukan. |
| Nilai muncul ganda | Kemungkinan murid pindah kelas; periksa tab kelas masing-masing. |
