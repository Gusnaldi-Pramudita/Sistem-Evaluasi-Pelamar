# Seleva V2 | Sistem Evaluasi Pelamar Berbasis AI

Seleva V2 membantu tim HR mengelola posisi pekerjaan, lamaran, berkas CV PDF privat, dan peninjauan bukti kualifikasi menggunakan **Google Gemini API (`gemini-3.5-flash-lite`)** yang diorkestrasi oleh **n8n** dan disimpan di **PostgreSQL**. AI hanya mengekstrak bukti faktual tanpa memberi skor, pemeringkatan, atau keputusan seleksi; **keputusan akhir tetap sepenuhnya di tangan HR yang berwenang**.

---

## Status Rilis & Ruang Lingkup

- **Status:** **Release Freeze — Siap Demonstrasi Lokal** pada branch `pengembangan/sistem-evaluasi-pelamar-v2` (seluruh 21 fase [ROADMAP.md](./dokumentasi/ROADMAP.md) selesai dan terverifikasi).
- **Batasan rilis ini:** Ditujukan untuk demonstrasi dan penggunaan lokal melalui antarmuka loopback (`127.0.0.1`). **Deployment publik** (internet/HTTPS publik) dan **kanal notifikasi eksternal nyata** (email/WhatsApp/Slack produksi) belum menjadi bagian dari rilis ini (`Pengiriman Notifikasi Keputusan HR (Test Sink)` sengaja tetap nonaktif).

---

## Panduan Menjalankan Seleva V2 dari Awal

### Prasyarat
- Windows dengan **Docker Desktop** terpasang (Docker CLI tersedia di `PATH`)
- **DBeaver** (untuk inspeksi database PostgreSQL lokal)
- API key **Google Gemini API**

### Langkah Instalasi & Menjalankan

1. **Siapkan konfigurasi lingkungan (`.env`)**
   - Salin `.env.example` menjadi `.env`; jangan gunakan nilai contoh untuk rahasia.
   - Isi password PostgreSQL (`POSTGRES_ADMIN_PASSWORD`, `APP_MIGRATOR_PASSWORD`, `APP_DB_PASSWORD`, `N8N_DB_PASSWORD`), `SESSION_SECRET`, `N8N_ENCRYPTION_KEY`, dan `N8N_WEBHOOK_TOKEN` dengan nilai acak yang kuat (contoh generator: `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`).
   - Isi konfigurasi Google Gemini AI pada `.env`:
     ```env
     AI_PROVIDER_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
     AI_PROVIDER_API_KEY=<kunci_api_gemini_anda>
     AI_MODEL=gemini-3.5-flash-lite
     ```
   - Pertahankan `.data/` dan `.env.local` apabila sudah tersedia (migrasi akun berjalan otomatis dan idempoten tanpa mengubah hash lama).

2. **Jalankan seluruh layanan Docker Compose**
   ```powershell
   docker compose config --quiet
   docker compose up -d --build
   docker compose ps -a
   ```
   Pastikan `aplikasi`, `basis-data`, dan `automasi` berstatus `Up (healthy)`, serta `migrasi` berstatus `Exited (0)`.

3. **Akses Layanan Lokal**
   - **Aplikasi Web Seleva:** `http://localhost:3000`
   - **Editor n8n:** `http://localhost:5678`
   - **PostgreSQL (via DBeaver):** Host `127.0.0.1`, Port `5432`, Database `evaluasi_pelamar` (user `evaluasi_aplikasi`) atau `automasi_n8n` (user `automasi_n8n`).

4. **Siapkan Credential & Workflow n8n (jika instalasi baru)**
   - Selesaikan setup owner di `http://localhost:5678`.
   - Impor workflow dari `automasi/n8n/workflow/` dan buat credential Header Auth `Token Internal Aplikasi` (`X-Webhook-Token` sesuai `N8N_WEBHOOK_TOKEN` di `.env`), lalu aktifkan `Penerimaan Lamaran` dan `Penanganan Kesalahan Automasi`. Rincian ada di [08-automasi-n8n.md](./dokumentasi/08-automasi-n8n.md).

---

## Perintah Pengujian (Node.js 24.11.1 via Docker)

```powershell
docker build --target pembangun -t seleva-penguji:node24 .
docker run --rm --entrypoint npm seleva-penguji:node24 test
docker run --rm --entrypoint npm seleva-penguji:node24 run lint
docker run --rm --entrypoint npm seleva-penguji:node24 run tipe
docker run --rm --entrypoint npm seleva-penguji:node24 run basis-data:validasi
docker run --rm --entrypoint npm seleva-penguji:node24 audit --audit-level=high
docker compose run --rm --no-deps migrasi npm run test:integrasi
```

---

## Indeks Dokumentasi Lengkap

Lihat juga [Indeks Direktori Dokumentasi](./dokumentasi/README.md) untuk navigasi seluruh dokumen di dalam folder `dokumentasi/`.

### Panduan Presentasi & Data Demonstrasi
- [Panduan Presentasi 16 Langkah & Tanya-Jawab Dosen](./dokumentasi/panduan-demonstrasi.md)
- [Data Demonstrasi Sintetis (2 Posisi, 3 Profil Fiktif, 3 CV PDF)](./data-demonstrasi/README.md)
- [Roadmap Pengembangan 21 Fase](./dokumentasi/ROADMAP.md)
- [Laporan Audit Akhir Seleva V2](./dokumentasi/22-laporan-audit-akhir.md)

### Dokumentasi Teknis & Arsitektur
- [01. Gambaran Umum Sistem](./dokumentasi/01-gambaran-umum-sistem.md)
- [02. Arsitektur Sistem & Diagram (Use Case, Activity, Sequence, Class, DFD 0/1, Flowchart, Docker)](./dokumentasi/02-arsitektur-sistem.md)
- [03. Struktur Folder](./dokumentasi/03-struktur-folder.md)
- [04. Teknologi yang Digunakan](./dokumentasi/04-teknologi-yang-digunakan.md)
- [05. Basis Data, ERD, Migrasi, & Panduan DBeaver](./dokumentasi/05-basis-data.md)
- [06. Dokumentasi API](./dokumentasi/06-dokumentasi-api.md)
- [07. Integrasi Kecerdasan Buatan (Google Gemini API)](./dokumentasi/07-integrasi-kecerdasan-buatan.md)
- [08. Automasi n8n & Diagram Workflow](./dokumentasi/08-automasi-n8n.md)
- [09. Penjelasan Source Code Aktual](./dokumentasi/09-penjelasan-source-code.md)

### Keamanan, Pengujian, Operasi, & Riwayat
- [10. Keamanan Sistem](./dokumentasi/10-keamanan-sistem.md)
- [11. Pengujian Sistem (11 Kategori & Tabel Kasus Uji)](./dokumentasi/11-pengujian-sistem.md)
- [12. Panduan Instalasi](./dokumentasi/12-panduan-instalasi.md)
- [13. Panduan Penggunaan](./dokumentasi/13-panduan-penggunaan.md)
- [14. Panduan Deployment](./dokumentasi/14-panduan-deployment.md)
- [15. Penanganan Masalah](./dokumentasi/15-penanganan-masalah.md)
- [16. Riwayat Perubahan](./dokumentasi/16-riwayat-perubahan.md)
- [17. Kamus Penamaan](./dokumentasi/17-kamus-penamaan.md)
- [21. Backup dan Recovery](./dokumentasi/21-backup-dan-recovery.md)
- [Skrip Backup PowerShell](./infrastruktur/skrip/cadangkan-basis-data.ps1) & [Skrip Restore Scratch](./infrastruktur/skrip/uji-pemulihan-scratch.ps1)
