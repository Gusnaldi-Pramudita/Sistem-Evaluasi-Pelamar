# Panduan Presentasi & Demonstrasi — Seleva V2

Panduan ini disusun mengikuti urutan presentasi agar demonstrasi berjalan lancar, terstruktur, dan mudah dijelaskan kepada dosen penguji.

> **Data Siap Pakai:** Gunakan posisi pekerjaan, profil fiktif, dan 3 berkas CV PDF sintetis yang sudah disiapkan pada [data-demonstrasi/README.md](../data-demonstrasi/README.md). Seluruh data tersebut bersifat fiktif/sintetis dan aman diproses saat demonstrasi.

---

## Persiapan 5 Menit Sebelum Presentasi

1. Pastikan seluruh container sehat melalui PowerShell:
   ```powershell
   docker compose ps -a
   ```
   Pastikan `aplikasi`, `basis-data`, dan `automasi` berstatus `Up (healthy)`, serta `migrasi` berstatus `Exited (0)`.
2. Buka tab browser berikut:
   - Aplikasi Seleva V2: `http://localhost:3000`
   - Editor n8n: `http://localhost:5678`
3. Buka **DBeaver** dan hubungkan ke `evaluasi_pelamar` (`127.0.0.1:5432`, user `evaluasi_aplikasi`). *(Jangan tampilkan file `.env` atau kata sandi di layar proyektor).*

---

## Urutan Presentasi (16 Langkah)

1. **Penjelasan Latar Belakang Sistem**
   - Proses penyaringan CV secara manual memakan waktu saat jumlah pelamar tinggi, sementara penggunaan AI tanpa kontrol berisiko menimbulkan bias, halusinasi, kebocoran data, atau keputusan otomatis yang tidak dapat dipertanggungjawabkan.
2. **Tujuan Pengembangan**
   - Membangun sistem evaluasi pelamar berbasis web yang mengotomatiskan ekstraksi fakta CV menggunakan workflow n8n dan Google Gemini API secara terstruktur, transparan, aman, serta **tetap menempatkan HR sebagai pengambil keputusan akhir** (tanpa skor atau penolakan otomatis oleh AI).
3. **Teknologi yang Digunakan**
   - Tunjukkan ringkasan stack pada [04-teknologi-yang-digunakan.md](./04-teknologi-yang-digunakan.md) dan gunakan tabel tanya-jawab teknologi di bagian akhir panduan ini.
4. **Arsitektur Sistem**
   - Tunjukkan diagram alur pada [02-arsitektur-sistem.md](./02-arsitektur-sistem.md) (arsitektur aplikasi, Docker Compose, sequence diagram, serta pembagian database `evaluasi_pelamar` dan `automasi_n8n`).
5. **Login Aplikasi** (`http://localhost:3000/login`)
   - Demonstrasikan bahwa akses langsung ke `/dashboard` tanpa sesi akan diarahkan ke `/login`, lalu masuk menggunakan akun administrator/HR.
6. **Demonstrasi Dashboard** (`http://localhost:3000/dashboard`)
   - Perlihatkan metrik aktual dari PostgreSQL (jumlah pelamar, posisi aktif, lamaran, menunggu tinjauan HR), panel **Status sistem** (PostgreSQL, Webhook n8n, Layanan AI), serta panel **Pemantauan automasi**.
7. **Pembuatan Posisi Pekerjaan** (`http://localhost:3000/evaluasi` atau `/pengaturan`)
   - Klik **Tambah posisi pekerjaan**, salin posisi `IT Support` (dan/atau `Network Engineer`) beserta persyaratannya dari `data-demonstrasi/README.md`, lalu simpan ke PostgreSQL.
8. **Input Pelamar** (`http://localhost:3000/evaluasi`)
   - Isi data pelamar fiktif (misalnya `Raka Pratama (Sintetis)`, email `raka.pratama@contoh.invalid`, telepon `+628110000101`).
9. **Upload CV** (`http://localhost:3000/evaluasi`)
   - Pilih `data-demonstrasi/cv-sintetis-1-it-support.pdf` (lalu dapat dilanjutkan dengan skenario `Network Engineer` atau profil parsial `Dimas Saputra`), kemudian klik **Kirim 1 CV**.
10. **Eksekusi Workflow n8n** (`http://localhost:5678`)
    - Buka workflow `Penerimaan Lamaran` untuk memperlihatkan alur webhook (`POST /webhook/evaluasi-cv` dengan Header Auth `X-Webhook-Token`), pengunduhan PDF dari `http://aplikasi:3000`, ekstraksi teks PDF, hingga cabang error `Penanganan Kesalahan Automasi`.
11. **Analisis Informasi CV melalui Google Gemini**
    - Jelaskan bahwa backend `/api/automasi/evaluasi-ai` mengirim konteks posisi + teks CV (`isiCv`) ke Google Gemini (`gemini-3.5-flash-lite`) dalam mode JSON terstruktur dengan proteksi *prompt injection* dan tanpa skor/peringkat.
12. **Penyimpanan Hasil pada PostgreSQL** (`http://localhost:3000/ringkasan`)
    - Kembali ke aplikasi, buka menu **Ringkasan Hasil**, dan klik **Lihat bukti dan tinjau** untuk memperlihatkan hasil nyata dari Gemini (ringkasan, bukti yang ditemukan, aspek yang perlu diverifikasi, informasi yang belum tersedia, dan pertanyaan wawancara).
13. **Pemeriksaan Database melalui DBeaver** (`127.0.0.1:5432` → `evaluasi_pelamar`)
    - Perlihatkan pada DBeaver bahwa data benar-benar tersimpan di tabel `posisi_pekerjaan`, `pelamar`, `lamaran`, `dokumen_pelamar`, `hasil_evaluasi`, `riwayat_automasi`, `tinjauan_hr`, dan `log_aktivitas`, termasuk diagram ERD bawaan DBeaver.
14. **Tinjauan oleh HR** (`http://localhost:3000/ringkasan`)
    - Di dalam modal detail evaluasi, pilih keputusan akhir HR (`Diterima oleh HR`, `Ditolak oleh HR`, atau `Perlu ditinjau ulang`), isi catatan HR, lalu klik **Simpan tinjauan HR**. Tunjukkan pembaruan status pada tabel dan DBeaver.
15. **Hasil Pengujian**
    - Sampaikan ringkasan hasil pengujian aktual dari [11-pengujian-sistem.md](./11-pengujian-sistem.md): 31/31 unit test lulus, integration & E2E Gemini lulus, Headless Chrome UI test 0 error/0 overflow, audit keamanan 0 kerentanan, serta backup & scratch restore lulus.
16. **Kesimpulan**
    - Seleva V2 telah terintegrasi penuh secara lokal (Next.js + PostgreSQL + Prisma + n8n + Google Gemini + Docker), berjalan stabil, menjaga privasi CV & kendali keputusan di tangan HR, dan siap digunakan untuk demonstrasi.

---

## Ringkasan Fungsi Teknologi (Persiapan Tanya-Jawab Dosen)

| Teknologi | Fungsi Utama di Seleva V2 (Jawaban Singkat) |
|---|---|
| **Next.js (App Router) & React 19** | Menyediakan antarmuka web HR sekaligus API server (`Route Handler`) sehingga autentikasi, validasi, dan panggilan API key Gemini tetap aman di sisi server. |
| **TypeScript** | Menjamin keamanan tipe data antara validasi input, query Prisma, respons API, dan komponen React untuk meminimalkan bug runtime. |
| **PostgreSQL 18.2** | Basis data relasional utama untuk menyimpan data lamaran, metadata dokumen, hasil evaluasi terstruktur, tinjauan HR, log audit, serta database terpisah bagi n8n. |
| **Prisma ORM 7 (`@prisma/adapter-pg`)** | Menjembatani kode TypeScript dengan PostgreSQL melalui schema terpusat, migrasi versi terstruktur, transaksi `Serializable`, dan query aman dari SQL Injection. |
| **n8n Self-Hosted** | Mesin orkestrasi workflow automasi (menerima webhook terautentikasi, mengunduh & mengekstrak teks PDF, memanggil layanan AI, serta mencatat status sukses/gagal dan error handling). |
| **Google Gemini API (`gemini-3.5-flash-lite`)** | Model AI generatif (via endpoint kompatibel OpenAI Chat Completions) yang mengekstrak bukti kualifikasi faktual, informasi belum tersedia, dan pertanyaan wawancara dalam format JSON terstruktur. |
| **Docker & Docker Compose** | Mengemas dan mengisolasi seluruh layanan (`aplikasi`, `basis-data`, `migrasi`, `automasi`) agar berjalan konsisten pada Node.js `24.11.1` dengan jaringan internal dan volume persisten. |
| **DBeaver** | Alat administrasi basis data di Windows untuk memeriksa isi 12 tabel PostgreSQL, relasi foreign key, query SQL, dan ERD melalui koneksi loopback `127.0.0.1:5432`. |
