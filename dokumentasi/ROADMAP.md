# Roadmap Pengembangan V2

Status ini mencerminkan pemeriksaan aktual terakhir. Tidak ada commit/push, reset database, penghapusan `.data`/`.env.local`, atau penghapusan volume utama.

## Status 21 fase

| Fase | Status | Bukti / pekerjaan tersisa |
|---|---|---|
| 01 — Audit repository | SELESAI DAN TERVERIFIKASI | Baseline historis tersedia di [laporan audit akhir](./22-laporan-audit-akhir.md). |
| 02 — Backup dan version control | SELESAI DAN TERVERIFIKASI | Backup privat dan restore scratch berhasil. Tidak membuat commit/push sesuai permintaan. |
| 03 — Penghapusan integrasi Vercel | SELESAI DAN TERVERIFIKASI | Integrasi deployment lokal yang tidak dipakai dibersihkan. |
| 04 — Project cleanup | SELESAI DAN TERVERIFIKASI | Aset starter yang tidak dipakai dibersihkan; build context Docker dibatasi. |
| 05 — Clean Architecture dan refactoring | DALAM PENGERJAAN | API/repository/validasi/service dipisah; legacy UI/auth belum seluruhnya direfaktor. |
| 06 — Standardisasi Bahasa Indonesia | DALAM PENGERJAAN | Modul custom dan dokumentasi utama berbahasa Indonesia; nama framework/kontrak lama dipertahankan untuk kompatibilitas. |
| 07 — Perancangan PostgreSQL | SELESAI DAN TERVERIFIKASI | ERD, relasi, indeks, enum, dan tabel domain dipulihkan pada restore scratch. |
| 08 — PostgreSQL di Docker | SELESAI DAN TERVERIFIKASI | Dua database terpisah; service sehat; port loopback `127.0.0.1:5432:5432` terverifikasi dari DBeaver. |
| 09 — ORM dan migrasi data | SELESAI DAN TERVERIFIKASI | Empat migrasi Prisma valid/diterapkan; migrasi akun idempoten; restore mempertahankan schema. |
| 10 — Backend dan API | SELESAI DAN TERVERIFIKASI | API inti, RBAC, CRUD, upload, retry, tinjauan, `/api/statistik-dashboard`, dan alur webhook + Gemini AI lolos uji E2E sintetis. |
| 11 — n8n self-hosted di Docker | SELESAI DAN TERVERIFIKASI | n8n sehat, memakai database/volume terpisah, timezone Jakarta; owner sudah dibuat. |
| 12 — Workflow automasi | SELESAI DAN TERVERIFIKASI | Credential Header Auth (`Token Internal Aplikasi`) terpasang; `webhookId` dan error handler `Susun Status Kegagalan` diperbaiki; `Penerimaan Lamaran` & `Penanganan Kesalahan Automasi` aktif (`active=true`) dan teruji E2E; `Pengiriman Notifikasi Keputusan HR (Test Sink)` tetap nonaktif. |
| 13 — AI evaluation engine | SELESAI DAN TERVERIFIKASI | Google Gemini API (`gemini-3.5-flash-lite`) melalui endpoint OpenAI Chat Completions kompatibel terintegrasi dengan retry terbatas, penanganan `429`, normalisasi endpoint, validasi JSON ketat, dan hasil tersimpan di `hasil_evaluasi`. |
| 14 — Frontend dan UI/UX | SELESAI DAN TERVERIFIKASI | Seluruh halaman (`/login`, `/dashboard`, `/evaluasi`, `/ringkasan`, `/pengaturan`, `/users`, `/bantuan`) dan alur interaktif diuji di Headless Chrome pada 1440px dan 390px dengan 0 console error dan 0 horizontal overflow. |
| 15 — Dockerization aplikasi | SELESAI DAN TERVERIFIKASI | Production build Node 24.11.1 berhasil; aplikasi berjalan non-root dan sehat. |
| 16 — Integrasi Docker Compose | SELESAI DAN TERVERIFIKASI | Tiga service sehat, konfigurasi valid, migrasi sukses, PostgreSQL loopback `127.0.0.1:5432` terverifikasi via DBeaver. |
| 17 — Security dan performance | SELESAI DAN TERVERIFIKASI | CSV formula injection diperbaiki; kerentanan `cross-spawn` ditutup via override `^7.1.2` (`npm audit`: 0 kerentanan); otorisasi, token internal, dan batas prompt injection terverifikasi (bukan uji penetrasi publik). |
| 18 — Backup dan recovery | SELESAI DAN TERVERIFIKASI | Backup PowerShell dan restore database/volume pada scratch berhasil (12 tabel aplikasi, 4 migrasi, 180 tabel n8n, 3 workflow, 17 berkas n8n). |
| 19 — Testing dan debugging | SELESAI DAN TERVERIFIKASI | 31/31 tes unit, ESLint, TypeScript, Prisma validation, `npm audit`, production build Node 24.11.1, `test:integrasi` aktif, E2E Gemini+n8n+PostgreSQL, dan uji browser headless Chrome lulus. |
| 20 — Dokumentasi Bahasa Indonesia | SELESAI DAN TERVERIFIKASI | README, arsitektur, database + DBeaver, API, AI Gemini, n8n, penjelasan source code, keamanan, pengujian, backup, riwayat, roadmap, laporan audit akhir, dan `panduan-demonstrasi.md` diperbarui sesuai kondisi aktual. |
| 21 — Final project validation | SELESAI DAN TERVERIFIKASI | Seluruh kriteria kesiapan demonstrasi lokal terverifikasi secara nyata tanpa data atau hasil evaluasi palsu. |

## Pemeriksaan runtime dan hasil terbaru

- Branch aktif: `pengembangan/sistem-evaluasi-pelamar-v2`.
- Docker CLI (`C:\Users\Guzman\AppData\Local\Programs\DockerDesktop\resources\bin`) telah ditambahkan ke User `PATH` tanpa menimpa entri lama.
- Image memakai Node.js 24.11.1; service `aplikasi` (`127.0.0.1:3000`), `basis-data` (`127.0.0.1:5432`), dan `automasi` (`127.0.0.1:5678`) sehat. `migrasi` selesai dengan kode keluar 0.
- Koneksi DBeaver ke `evaluasi_pelamar` melalui `127.0.0.1:5432` telah diverifikasi manual oleh pengguna (seluruh 12 tabel terbaca).
- n8n: owner telah dibuat; credential Header Auth `Token Internal Aplikasi` (`X-Webhook-Token`) telah diimpor dari `.env`; bug `webhookId` pada node Webhook dan error handler `Susun Status Kegagalan` pada `penerimaan-lamaran.json` telah diperbaiki; workflow `Penerimaan Lamaran` dan `Penanganan Kesalahan Automasi` aktif (`active=true`), sedangkan `Pengiriman Notifikasi Keputusan HR (Test Sink)` tetap nonaktif.
- Integrasi **Google Gemini API** (`https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`, model `gemini-3.5-flash-lite`) terverifikasi E2E: PDF sintetis → ekstraksi teks n8n → panggilan server-side Gemini → validasi JSON ketat → tersimpan ke PostgreSQL `hasil_evaluasi` (`penyedia_model = generativelanguage.googleapis.com`, `nama_model = gemini-3.5-flash-lite`), `riwayat_automasi` (`BERHASIL`), `tinjauan_hr`, dan `log_aktivitas`. Percobaan retry setelah `BERHASIL` ditolak (`409`).
- `npm test`: **31/31 lulus**; ESLint, TypeScript (`tsc --noEmit`), Prisma validation, `npm audit --audit-level=high` (**0 kerentanan** setelah override `cross-spawn` `^7.1.2`), production build Node 24.11.1, Docker Compose validation, serta `npm run test:integrasi` aktif seluruhnya lulus.
- Uji visual & interaktif Headless Chrome CDP lulus pada `/login`, `/dashboard`, `/evaluasi`, `/ringkasan` (+ modal bukti & tinjauan HR), `/pengaturan`, `/users`, `/bantuan`, dan mobile `390x844` dengan 0 runtime exception, 0 console error, dan 0 horizontal overflow.
- Backup dan restore scratch (`cadangkan-basis-data.ps1` + `uji-pemulihan-scratch.ps1`) lulus: 12 tabel aplikasi, 4 migrasi, 180 tabel n8n, 3 workflow, 17 berkas volume n8n pulih tanpa menyentuh database/volume utama.

## Langkah manual opsional (pasca-demonstrasi)

- Jika ingin mengaktifkan pengiriman notifikasi eksternal nyata setelah keputusan HR, konfigurasikan kanal notifikasi yang disetujui secara terpisah (saat ini `Pengiriman Notifikasi Keputusan HR (Test Sink)` sengaja tetap nonaktif sesuai aturan).
- Sebelum commit/push ke repositori jarak jauh, tinjau seluruh perubahan dan pastikan `.env`, `.env.local`, `.data/`, dan cadangan tetap di luar Git.

## Catatan audit baseline (historis, sebelum implementasi lanjutan)

### Fase 01 — Audit repository

- **Permasalahan/root cause:** tidak ada database, Docker, workflow export, atau test suite; akun disimpan JSON, kandidat contoh ada di state browser.
- **Solusi:** inventaris source, API, package, environment key names, `.data` metadata/schema (tanpa nilai), runtime, dan dokumen.
- **File dibuat/diubah/dihapus:** `dokumentasi/22-laporan-audit-akhir.md`; tidak menghapus data.
- **Perintah/pengujian:** `git status`, inventory PowerShell, pemeriksaan struktur JSON tanpa nilai, `node --version`, `npm --version`, pemeriksaan Docker.
- **Hasil:** satu record pengguna lokal; Docker CLI dan n8n port 5678 tidak tersedia.
- **Blocker:** provider AI dan workflow n8n berada di luar repository.

### Fase 02 — Backup dan version control

- **Permasalahan/root cause:** perubahan lokal belum di-commit dan data auth berada di `.data`.
- **Solusi:** branch `pengembangan/sistem-evaluasi-pelamar-v2` dibuat tanpa mengubah working tree; strategi backup tertulis.
- **File dibuat/diubah/dihapus:** `dokumentasi/21-backup-dan-recovery.md`; tidak menyalin `.data`/`.env.local`.
- **Perintah/pengujian:** `git switch -c ...`, `git status`.
- **Hasil:** branch aktif sesuai permintaan; tidak ada commit/push.
- **Blocker:** backup terisolasi belum dibuat; branch bukan backup perubahan belum di-commit.

### Fase 03 — Penghapusan integrasi Vercel

- **Permasalahan/root cause:** metadata `.vercel` lokal masih ada dari konfigurasi lama.
- **Solusi:** hapus metadata lokal; pertahankan Next.js dan aturan ignore `.vercel`.
- **File dibuat/diubah/dihapus:** `.vercel/` dihapus pada fase cleanup sebelumnya; tidak ada file konfigurasi/dependency/deployment Vercel aktif ditemukan.
- **Perintah/pengujian:** `rg` referensi Vercel; cek dependency.
- **Hasil:** tidak ada referensi Vercel di source/package/env/README.
- **Blocker:** tidak ada untuk repository lokal; layanan daring tidak disentuh.

### Fase 04 — Project cleanup

- **Permasalahan/root cause:** aset starter dan satu komponen tidak terpakai, cache lokal, dan belum ada aturan build context Docker.
- **Solusi:** hapus hanya target tanpa referensi; tambah ignore data pribadi, cache, dan berkas lokal.
- **File dibuat/diubah/dihapus:** `.dockerignore`, `.gitignore`; lima SVG `public/` dan `SubmitLoadingOverlay.tsx` dihapus; cache build dibersihkan.
- **Perintah/pengujian:** pencarian referensi, `git check-ignore`, lint/build, smoke test.
- **Hasil:** file `.env.local`, `.data`, PDF, cache dan metadata lokal di-ignore; data tetap ada.
- **Blocker:** tidak ada untuk cleanup; implementasi image Docker menunggu Docker CLI.

### Fase 05 — Clean Architecture dan refactoring

- **Status:** belum dimulai.
- **Masalah/root cause:** logic auth, penyimpanan akun, handler API, dan state kandidat masih berorientasi file/UI.
- **Rencana solusi:** tentukan batas domain/service/repository sesuai kebutuhan aktual tanpa membuat folder kosong atau abstraksi prematur.
- **File/perintah/tes:** belum ada pada fase ini.
- **Blocker:** perlu menyepakati migrasi bertahap supaya perubahan lama tetap dapat dijalankan.

### Fase 06 — Standardisasi Bahasa Indonesia

- **Status:** sebagian dokumentasi dan alias evaluasi Indonesia sudah tersedia; refactor penuh belum dimulai.
- **Masalah/root cause:** identifier campuran serta field/role legacy menjadi kontrak JSON/API.
- **Rencana solusi:** mapping dan rename simbol per modul, pertahankan konvensi Next.js serta kontrak sampai migrasi kompatibel tersedia.
- **File/perintah/tes:** belum ada perubahan fase baru.
- **Blocker:** rename field persistensi tanpa migrasi dapat membuat akun tidak terbaca.

### Fase 07 — Perancangan PostgreSQL

- **Status:** belum dimulai.
- **Masalah/root cause:** tidak ada schema/database existing dan kebutuhan produksi belum tercermin dalam domain model.
- **Rencana solusi:** rancang ERD minimum dari alur pelamar, posisi, lamaran, dokumen, evaluasi, tinjauan HR, dan audit yang benar-benar diperlukan.
- **File/perintah/tes:** belum ada.
- **Blocker:** perlu menetapkan lifecycle lamaran, retensi dokumen, dan relasi user/role sebelum schema final.

### Fase 08 — PostgreSQL di Docker

- **Status:** terblokir.
- **Masalah/root cause:** Docker CLI/Compose tidak tersedia.
- **Rencana solusi:** service `basis-data`, dua database logis dan user runtime terpisah, volume persisten, health check, internal network, backup.
- **File/perintah/tes:** belum dibuat; `docker compose config` belum dapat dijalankan.
- **Blocker:** pasang/aktifkan Docker Engine dan Compose sebelum implementasi yang dapat diverifikasi.

### Fase 09 — ORM dan migrasi data

- **Status:** belum dimulai.
- **Masalah/root cause:** Prisma/PostgreSQL belum ada.
- **Rencana solusi:** pilih Prisma setelah kompatibilitas dan koneksi runtime tervalidasi; migrasi akun JSON idempoten tanpa menghapus sumber.
- **File/perintah/tes:** belum dibuat.
- **Blocker:** menunggu schema Fase 07 dan database Fase 08.

### Fase 10 — Backend dan API

- **Status:** belum dimulai.
- **Masalah/root cause:** belum ada persistensi pelamar dan hasil, pagination/search, rate limit, atau audit endpoint.
- **Rencana solusi:** implementasi API Bahasa Indonesia melalui service/repository, validasi, dan otorisasi server.
- **File/perintah/tes:** belum dibuat.
- **Blocker:** menunggu kontrak database dan keputusan lifecycle data.

### Fase 11 — n8n self-hosted di Docker

- **Status:** terblokir.
- **Masalah/root cause:** Docker dan instance/config n8n tidak tersedia.
- **Rencana solusi:** pin image versi, PostgreSQL terpisah, encryption key persisten, akses editor loopback, health check dan retensi.
- **File/perintah/tes:** belum dibuat.
- **Blocker:** Docker; versi/konfigurasi owner n8n harus diverifikasi sebelum membuat compose.

### Fase 12 — Workflow automasi

- **Status:** terblokir.
- **Masalah/root cause:** tidak ada workflow export atau credentials/provider yang dapat diaudit.
- **Rencana solusi:** impor/perbaiki workflow existing sebelum menambah workflow baru; gunakan webhook auth, correlation/idempotency, retry yang aman, dan human review.
- **File/perintah/tes:** belum dibuat.
- **Blocker:** akses n8n dan workflow existing diperlukan; JSON tidak akan direka sebagai salinan workflow yang belum diketahui.

### Fase 13 — AI evaluation engine

- **Status:** terblokir sebagian.
- **Masalah/root cause:** tidak ada konfigurasi provider/model di source yang dapat diverifikasi; AI hanya melalui kontrak webhook.
- **Rencana solusi:** pertahankan provider existing setelah diidentifikasi, validasi JSON, perlindungan prompt injection, bukti CV dan tinjauan manusia.
- **File/perintah/tes:** belum dibuat.
- **Blocker:** identitas provider/model dan credential tidak tersedia untuk audit.

### Fase 14 — Frontend dan UI/UX

- **Status:** belum dimulai.
- **Masalah/root cause:** dashboard memakai state dan data contoh, bukan API/database.
- **Rencana solusi:** hubungkan halaman pada API persisten; pertahankan aksesibilitas, state loading/error/empty, dan keputusan final HR.
- **File/perintah/tes:** belum dibuat.
- **Blocker:** menunggu API Fase 10 dan model domain.

### Fase 15 — Dockerization aplikasi

- **Status:** terblokir untuk validasi.
- **Masalah/root cause:** tidak ada Docker CLI; belum ada `Dockerfile`.
- **Rencana solusi:** multi-stage, `npm ci`, runtime non-root, health check, tanpa secret/data lokal di image.
- **File/perintah/tes:** `.dockerignore` dibuat; Dockerfile belum dibuat.
- **Blocker:** Docker Engine/Compose untuk build dan smoke test.

### Fase 16 — Integrasi Docker Compose

- **Status:** terblokir.
- **Masalah/root cause:** service aplikasi/database/n8n belum tersedia dan Docker CLI tidak ada.
- **Rencana solusi:** tiga service pada network privat dengan hostname service, persistent volumes dan readiness dependencies.
- **File/perintah/tes:** `compose.yaml` belum dibuat; validasi belum berjalan.
- **Blocker:** Docker Engine/Compose dan versi image yang tervalidasi.

### Fase 17 — Security dan performance

- **Status:** audit awal; hardening akhir belum dimulai.
- **Masalah/root cause:** upload hanya dibatasi ukuran/ekstensi/MIME, webhook outbound tanpa token khusus, belum ada rate limit/retensi.
- **Solusi yang sudah ada:** sesi HMAC, scrypt, izin server-side, pembatasan PDF 4 MB, `.env`/`.data` ignore; audit npm sebelumnya 0 vulnerability.
- **File/perintah/tes:** audit manual dan dependency audit sebelumnya; belum ada audit keamanan akhir.
- **Blocker:** n8n, database, storage dan deployment runtime belum tersedia.

### Fase 18 — Backup dan recovery

- **Status:** strategi awal tersedia; implementasi belum dimulai.
- **Masalah/root cause:** belum ada DB/volume/workflow yang dapat dicadangkan.
- **Solusi:** panduan backup lokal dan syarat restore terisolasi ditulis.
- **File dibuat:** `dokumentasi/21-backup-dan-recovery.md`.
- **Tes/blocker:** script/restore test menunggu PostgreSQL dan Docker.

### Fase 19 — Testing dan debugging

- **Status:** pemeriksaan dasar tersedia; suite lengkap belum dimulai.
- **Hasil existing:** lint, TypeScript, build, smoke test halaman/API, audit npm dan browser console telah dijalankan pada pekerjaan sebelumnya.
- **Masalah/root cause:** tidak ada unit/integration/E2E test runner.
- **Rencana:** tambah test setelah service/domain dibuat, lalu integrasi database, n8n, AI, Docker, backup.
- **Blocker:** Docker/n8n/database/provider tidak tersedia.

### Fase 20 — Dokumentasi Bahasa Indonesia

- **Status:** dokumentasi baseline 01–18 tersedia; dokumentasi final V2 belum lengkap.
- **Masalah/root cause:** implementasi PostgreSQL, Docker, workflow dan migrasi belum ada untuk didokumentasikan.
- **Solusi:** audit/backup plan saat ini dicatat pada dokumen 21–22.
- **Blocker:** isi final ERD, Docker, migrasi dan workflow menunggu implementasi yang terverifikasi.

### Fase 21 — Final project validation

- **Status:** belum dimulai.
- **Masalah/root cause:** service utama PostgreSQL, Docker, n8n, AI dan persistensi belum tersedia.
- **Rencana:** validasi build, migration, API, service discovery, workflow, backup/restore, keamanan dan human review.
- **Blocker:** penyelesaian fase sebelumnya dan konfigurasi manual provider/credentials.

## Prosedur update

Setelah setiap fase, perbarui status dan catatan masalah, akar penyebab, perubahan file, alasan, perintah, tes, serta blocker berdasarkan hasil aktual. Jangan menandai fase selesai hanya karena file konfigurasi telah dibuat.
