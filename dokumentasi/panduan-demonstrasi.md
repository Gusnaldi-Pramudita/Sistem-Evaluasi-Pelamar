# Panduan Demonstrasi Sistem Evaluasi Pelamar Berbasis AI (Seleva V2)

Panduan ini disusun agar demonstrasi sistem dapat dilakukan secara runtut, jelas, dan langsung menampilkan data aktual di PostgreSQL, n8n, serta antarmuka web.

## Persiapan Sebelum Presentasi

1. Pastikan Docker Desktop berjalan dan seluruh container sehat melalui PowerShell:
   ```powershell
   docker compose ps -a
   ```
   Pastikan `aplikasi` (`127.0.0.1:3000`), `basis-data` (`127.0.0.1:5432`), dan `automasi` (`127.0.0.1:5678`) berstatus `Up (healthy)`, serta `migrasi` berstatus `Exited (0)`.
2. Buka tab browser berikut sebelum mulai presentasi:
   - Aplikasi Seleva: `http://localhost:3000`
   - Editor n8n: `http://localhost:5678`
3. Buka **DBeaver** dengan koneksi ke database `evaluasi_pelamar` (`127.0.0.1:5432`, user `evaluasi_aplikasi`).
4. Siapkan berkas CV PDF sintetis (tidak mengandung data pribadi pelamar nyata).

## Urutan Presentasi dan Fitur yang Ditampilkan

### Langkah 1 — Halaman Login dan Keamanan Akses
- **Halaman:** `http://localhost:3000/login`
- **Yang diperlihatkan:**
  - Tampilan login Seleva yang responsif dan autentikasi berbasis cookie `HttpOnly` + HMAC + `scrypt`.
  - Masuk menggunakan akun administrator / HR yang terdaftar di PostgreSQL.

### Langkah 2 — Dashboard dan Monitoring Sistem Aktual
- **Halaman:** `http://localhost:3000/dashboard`
- **Yang diperlihatkan:**
  - Kartu metrik aktual dari PostgreSQL: **Jumlah pelamar**, **Posisi pekerjaan aktif**, **Jumlah lamaran**, **Menunggu tinjauan HR**.
  - Panel **Status sistem** yang memverifikasi koneksi PostgreSQL, status webhook n8n, dan kesiapan layanan AI (tanpa menampilkan kredensial).
  - Panel **Pemantauan automasi** yang mencatat statistik eksekusi (`Menunggu`, `Berjalan`, `Berhasil`, `Gagal`, `Percobaan ulang`) serta tombol **Coba ulang** untuk tugas gagal yang memenuhi syarat.

### Langkah 3 — Membuat Posisi Pekerjaan dan Mengunggah CV Sintetis
- **Halaman:** `http://localhost:3000/evaluasi` (atau `/pengaturan`)
- **Yang diperlihatkan:**
  - Klik **Tambah posisi pekerjaan**, masukkan nama posisi sintetis (misalnya `Backend Engineer Node.js`) beserta persyaratan pekerjaan, lalu simpan ke PostgreSQL.
  - Pilih posisi yang baru dibuat — uraian persyaratan tampil di formulir.
  - Unggah berkas CV PDF sintetis (maksimal 4 MB) dan isi data pelamar sintetis (nama, email, nomor telepon opsional).
  - Klik **Kirim CV** untuk menyimpan pelamar, lamaran, dokumen ke persistent volume, serta memicu webhook n8n.

### Langkah 4 — Menunjukkan Workflow Automasi di n8n
- **Halaman:** `http://localhost:5678`
- **Yang diperlihatkan:**
  - Workflow `Penerimaan Lamaran`: alur mulai dari webhook `POST /webhook/evaluasi-cv` (Header Auth `X-Webhook-Token`), validasi permintaan, pengambilan konteks lamaran dan dokumen CV via `http://aplikasi:3000`, ekstraksi teks PDF, pemanggilan `/api/automasi/evaluasi-ai`, validasi struktur JSON, hingga penyimpanan hasil ke `/api/evaluasi/hasil` dan cabang penanganan kesalahan.
  - Workflow `Penanganan Kesalahan Automasi` dan `Pengiriman Notifikasi Keputusan HR (Test Sink)`.
  - Catatan penting: jika credential Header Auth atau konfigurasi provider AI (`.env`) belum aktif, jelaskan secara transparan bahwa backend mencatat kegagalan di tabel `riwayat_automasi` tanpa membuat hasil evaluasi palsu.

### Langkah 5 — Ringkasan Hasil, Bukti Kualifikasi, dan Tinjauan Akhir HR
- **Halaman:** `http://localhost:3000/ringkasan`
- **Yang diperlihatkan:**
  - Tabel daftar lamaran dari PostgreSQL beserta filter pencarian, filter posisi, dan tombol **Ekspor CSV** (aman dari formula injection).
  - Klik **Lihat bukti dan tinjau** untuk membuka modal detail evaluasi: ringkasan, bukti yang ditemukan, aspek yang perlu diverifikasi, informasi yang belum tersedia, dan pertanyaan wawancara — **tanpa skor/peringkat otomatis**.
  - Simpan keputusan akhir HR (`Perlu ditinjau ulang`, `Diterima oleh HR`, atau `Ditolak oleh HR`) dan catatan tinjauan.

### Langkah 6 — Verifikasi Langsung di PostgreSQL melalui DBeaver
- **Aplikasi:** **DBeaver** (`127.0.0.1:5432` → `evaluasi_pelamar`)
- **Yang diperlihatkan:**
  - Daftar tabel (`posisi_pekerjaan`, `pelamar`, `lamaran`, `dokumen_pelamar`, `hasil_evaluasi`, `tinjauan_hr`, `riwayat_automasi`, `log_aktivitas`).
  - Diagram ERD dan foreign key antar-tabel.
  - Query SQL yang membuktikan data lamaran, dokumen, riwayat automasi, dan keputusan HR benar-benar tersimpan secara persisten.

## Catatan Transparansi Saat Presentasi

- AI diposisikan sebagai **alat bantu ekstraksi fakta** untuk mempercepat peninjauan manusia, bukan pengambil keputusan otomatis.
- Seluruh dokumen CV diperlakukan sebagai input tidak tepercaya (*untrusted input*) untuk mencegah *prompt injection*.
- Jika layanan AI provider belum dikonfigurasi pada `.env`, bagian ekstraksi AI ditunjukkan dari sisi kontrak validasi JSON, arsitektur keamanan, dan mekanisme pencatatan kegagalan yang jujur.
