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
| 08 — PostgreSQL di Docker | SELESAI DAN TERVERIFIKASI | Dua database terpisah; service sehat; port PostgreSQL tidak dipublikasikan ke host. |
| 09 — ORM dan migrasi data | SELESAI DAN TERVERIFIKASI | Empat migrasi Prisma valid/diterapkan; migrasi akun idempoten; restore mempertahankan schema. |
| 10 — Backend dan API | DALAM PENGERJAAN | API inti, RBAC, CRUD, upload, retry, tinjauan dan idempotensi lolos uji sintetis; hasil AI/workflow aktif belum diuji. |
| 11 — n8n self-hosted di Docker | SELESAI DAN TERVERIFIKASI | n8n sehat, memakai database/volume terpisah, timezone Jakarta; owner masih perlu dibuat. |
| 12 — Workflow automasi | MEMBUTUHKAN KONFIGURASI MANUAL | Tiga workflow diimpor nonaktif; perlu owner, Header Auth credential, pengujian runtime, lalu aktivasi yang disetujui. |
| 13 — AI evaluation engine | MEMBUTUHKAN KONFIGURASI MANUAL | Service HTTPS kompatibel OpenAI Chat Completions dan validasi JSON tersedia; provider, key, dan model belum dikonfigurasi. |
| 14 — Frontend dan UI/UX | DALAM PENGERJAAN | Login diuji visual pada 390/768/1440 px; halaman workspace dan alur berautentikasi belum diuji di browser. |
| 15 — Dockerization aplikasi | SELESAI DAN TERVERIFIKASI | Production build Node 24.11.1 berhasil; aplikasi berjalan non-root dan sehat. |
| 16 — Integrasi Docker Compose | SELESAI DAN TERVERIFIKASI | Tiga service sehat, konfigurasi valid, migrasi sukses, PostgreSQL internal-only. |
| 17 — Security dan performance | DALAM PENGERJAAN | CSV formula injection diperbaiki; audit dependency nol kerentanan. Audit penetrasi, retensi, dan pengukuran performa menyeluruh belum dilakukan. |
| 18 — Backup dan recovery | SELESAI DAN TERVERIFIKASI | Backup PowerShell dan restore database/volume pada scratch berhasil; file dokumen tidak ada pada volume snapshot. |
| 19 — Testing dan debugging | DALAM PENGERJAAN | 29 tes otomatis, lint/type/Prisma/audit/build, integrasi API sintetis, dan login visual lulus; AI/n8n E2E belum tersedia. |
| 20 — Dokumentasi Bahasa Indonesia | DALAM PENGERJAAN | README, API, AI, n8n, keamanan, backup, roadmap, dan audit diperbarui; dokumentasi tiap file belum mencakup semua source. |
| 21 — Final project validation | TERBLOKIR | Memerlukan owner/credential n8n dan provider AI sebelum uji workflow/E2E final. |

## Pemeriksaan runtime dan hasil terbaru

- Branch aktif: `pengembangan/sistem-evaluasi-pelamar-v2`.
- Image memakai Node.js 24.11.1; service `aplikasi`, `basis-data`, dan `automasi` sehat. Migrator selesai dengan kode keluar 0.
- Compose config valid. Database `evaluasi_pelamar` dan `automasi_n8n` terpisah; PostgreSQL hanya pada jaringan internal.
- Database aplikasi berisi 11 tabel domain (`dokumen_pelamar`, `hasil_evaluasi`, `kriteria_evaluasi`, `lamaran`, `log_aktivitas`, `pelamar`, `pengguna`, `peran`, `posisi_pekerjaan`, `riwayat_automasi`, `tinjauan_hr`) dan `_prisma_migrations`.
- Keempat migrasi Prisma tercatat selesai. Migrasi akun lama tidak mengubah hash maupun menghapus `.data`.
- n8n berisi tiga workflow dan semuanya `active=false`; halaman runtime menunjukkan `/setup`, jadi owner belum dibuat.
- `npm test`: 29/29 lulus; ESLint, TypeScript, Prisma validation, `npm audit --audit-level=high` (0 kerentanan), production build Node 24.11.1, dan Docker Compose validation lulus.
- Uji integrasi sintetis memverifikasi login, otorisasi, posisi, pelamar, lamaran, idempotensi, upload PDF, retry maksimum tiga kali, tinjauan HR, dan status gagal yang tidak sukses-palsu saat webhook nonaktif.
- Login diuji pada desktop, tablet, dan mobile tanpa overflow horizontal, error console, atau respons gagal; halaman workspace belum diuji dengan akun HR di browser.
- Backup dan restore scratch: 12 tabel aplikasi/4 migrasi, 180 tabel n8n/3 workflow, enam berkas n8n pulih; volume dokumen kosong saat snapshot. Resource utama tidak disentuh.
- Security review memperbaiki satu risiko formula injection CSV dan menambahkan dua tes regresi. AI, n8n terautentikasi/aktif, provider, dan workflow E2E belum diuji.

## Langkah manual sebelum aktivasi

1. Buat owner di `http://localhost:5678/setup`.
2. Buat credential **Header Auth** bernama `Token Internal Aplikasi`, header `X-Webhook-Token`, dengan nilai dari `N8N_WEBHOOK_TOKEN` di `.env`.
3. Pasang credential pada node yang tercantum di [panduan n8n](./08-automasi-n8n.md); jangan menyalin secret ke chat, JSON, atau Git.
4. Konfigurasikan `AI_PROVIDER_URL`, `AI_PROVIDER_API_KEY`, dan `AI_MODEL` secara lokal pada `.env`, lalu bangun ulang aplikasi.
5. Uji workflow dengan CV sintetis, validasi respons/persistensi/idempotensi/error/retry, dan keputusan HR tersimpan. Aktifkan hanya setelah semua langkah tersebut lulus.

Jangan menandai fase 12, 13, atau 21 selesai sebelum konfigurasi dan uji runtime yang bergantung padanya benar-benar dilakukan.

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
