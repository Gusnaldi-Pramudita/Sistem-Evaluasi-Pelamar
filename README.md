# Seleva | Sistem Evaluasi Pelamar

Seleva membantu HR mengelola lamaran dan meninjau bukti kualifikasi dari CV. AI hanya menyajikan informasi pendukung; sistem tidak memberi skor/peringkat atau keputusan penerimaan maupun penolakan. Keputusan akhir tetap milik HR yang berwenang.

## Status runtime terakhir

Docker Compose menjalankan `aplikasi` (`http://localhost:3000`), `basis-data` (`127.0.0.1:5432`), dan `automasi` (`http://localhost:5678`) dalam kondisi sehat (`Up (healthy)`), dengan `migrasi` selesai (`Exited (0)`). Empat migrasi Prisma telah diterapkan, koneksi DBeaver terverifikasi, credential Header Auth `Token Internal Aplikasi` terpasang, workflow `Penerimaan Lamaran` & `Penanganan Kesalahan Automasi` aktif, serta integrasi **Google Gemini API (`gemini-3.5-flash-lite`)** melalui endpoint OpenAI Chat Completions kompatibel telah teruji end-to-end hingga tersimpan ke PostgreSQL. Workflow `Pengiriman Notifikasi Keputusan HR (Test Sink)` tetap nonaktif.

## Menjalankan dengan Docker Compose

1. Salin `.env.example` menjadi `.env`; jangan gunakan contoh nilai rahasia.
2. Ganti setiap nilai `GANTI_...` dengan rahasia acak yang URL-safe. Contoh membuat nilai heksadesimal: `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. Pertahankan akun lokal pada `.data/`. Jika belum ada akun, isi `INITIAL_ADMIN_USERNAME` dan `INITIAL_ADMIN_PASSWORD` sebelum startup pertama.
4. Jalankan:

   ```powershell
   docker compose config --quiet
   docker compose up -d --build
   docker compose ps
   ```

Aplikasi tersedia di `http://localhost:3000`, editor n8n di `http://localhost:5678`, dan PostgreSQL di `127.0.0.1:5432` (khusus loopback host untuk DBeaver, bukan jaringan publik). Volume bernama menyimpan database, data n8n, dan dokumen CV.

Compose membaca `.env`, bukan `.env.local`. Jangan mengubah password database di `.env` setelah volume dibuat kecuali password role di PostgreSQL juga dirotasi. Jangan pernah menghapus volume untuk menjalankan migrasi.

## Node.js dan perintah pemeriksaan

Image aplikasi dan migrator menggunakan Node.js 24.11.1 sesuai rentang versi project (`>=24.11.1 <25`). Gunakan Node.js 24.11.1 juga untuk perintah lokal. Validasi lengkap tersedia dalam image Docker tahap `pembangun`:

```powershell
docker build --target pembangun -t seleva-penguji:node24 .
docker run --rm --entrypoint npm seleva-penguji:node24 test
docker run --rm --entrypoint npm seleva-penguji:node24 run lint
docker run --rm --entrypoint npm seleva-penguji:node24 run tipe
docker run --rm --entrypoint npm seleva-penguji:node24 run basis-data:validasi
docker run --rm --entrypoint npm seleva-penguji:node24 audit --audit-level=high
```

Uji integrasi API sintetis menggunakan jaringan Compose dan dijalankan hanya setelah service sehat:

```powershell
docker compose run --rm --no-deps migrasi npm run test:integrasi
```

Pengujian ini membuat lalu menghapus record basis data sintetis. PDF sintetis yang diunggah berada pada volume dokumen; hapus hanya berkas uji yang ditunjukkan pada keluaran skrip setelah tes. Pengujian final membersihkan berkas uji yang dibuat.

## Basis data dan akun lama

Schema, ERD, tabel, status migrasi, dan instruksi migrasi akun ada di [dokumentasi basis data](./dokumentasi/05-basis-data.md). Migrasi `.data/users.json` bersifat read-only, mempertahankan identifier, role, dan hash scrypt, dan aman dijalankan ulang. Berkas `.data/` dan `.env.local` tetap dipertahankan.

## n8n dan AI

Workflow `Penerimaan Lamaran` dan `Penanganan Kesalahan Automasi` telah diimpor, terhubung dengan credential Header Auth `Token Internal Aplikasi` (`X-Webhook-Token`), dan aktif (`active=true`). Workflow `Pengiriman Notifikasi Keputusan HR (Test Sink)` tetap nonaktif dan hanya merupakan test sink lokal tanpa pengiriman email/pesan nyata. Layanan AI menggunakan Google Gemini API (`AI_PROVIDER_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`, `AI_MODEL=gemini-3.5-flash-lite`) melalui panggilan server-side pada `POST /api/automasi/evaluasi-ai`. Rincian ada di [panduan n8n](./dokumentasi/08-automasi-n8n.md) dan [integrasi AI](./dokumentasi/07-integrasi-kecerdasan-buatan.md).

## Dokumentasi

- [Roadmap dan status 21 fase](./dokumentasi/ROADMAP.md)
- [Panduan demonstrasi](./dokumentasi/panduan-demonstrasi.md)
- [Gambaran arsitektur](./dokumentasi/01-gambaran-umum-sistem.md)
- [Dokumentasi API](./dokumentasi/06-dokumentasi-api.md)
- [Basis data dan ERD](./dokumentasi/05-basis-data.md)
- [Automasi n8n](./dokumentasi/08-automasi-n8n.md)
- [Integrasi AI](./dokumentasi/07-integrasi-kecerdasan-buatan.md)
- [Backup dan recovery](./dokumentasi/21-backup-dan-recovery.md)
- [Skrip backup PowerShell](./infrastruktur/skrip/cadangkan-basis-data.ps1)
- [Laporan audit akhir](./dokumentasi/22-laporan-audit-akhir.md)
