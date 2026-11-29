# 22. Laporan Audit Akhir Seleva V2

**Tanggal verifikasi:** 29 November 2026  
**Branch:** `pengembangan/sistem-evaluasi-pelamar-v2`  
**Kesimpulan:** stack lokal aplikasi/PostgreSQL/n8n berjalan dan banyak jalur inti terverifikasi. Sistem **belum siap produksi** karena owner dan credential n8n serta provider AI belum dikonfigurasi; workflow tetap nonaktif dan AI end-to-end belum diuji.

## Ringkasan arsitektur

- **Aplikasi:** Next.js App Router, TypeScript, React, Prisma 7.10.1 dan adapter `pg`; Docker image memakai Node.js 24.11.1.
- **Database:** PostgreSQL 18.2 Alpine pada service `basis-data`; database aplikasi `evaluasi_pelamar` dan database n8n `automasi_n8n` menggunakan role terpisah.
- **Automasi:** n8n 2.49.8 pada service `automasi`; service berkomunikasi menggunakan hostname Compose, bukan `localhost`.
- **Dokumen:** PDF disimpan pada volume `volume-dokumen-pelamar`; PostgreSQL menyimpan metadata/hash/kunci berkas.
- **AI:** server-side HTTPS `fetch` menuju endpoint kompatibel OpenAI Chat Completions; tidak menggunakan SDK khusus.
- **Jaringan:** aplikasi dan editor n8n hanya dipublikasikan ke loopback host; PostgreSQL tidak dipublikasikan.

Rincian folder, aliran sistem, use case, activity, sequence, class/domain, data flow, flow sistem, dan jaringan ada di [arsitektur aktual](./02-arsitektur-sistem.md). ERD ada di [dokumentasi database](./05-basis-data.md); diagram workflow n8n di [dokumentasi automasi](./08-automasi-n8n.md).

## Source code utama

| Lokasi | Fungsi |
|---|---|
| `src/app/api/` | Route autentikasi, posisi, pelamar, lamaran, dokumen, evaluasi, tinjauan, health, dan automasi |
| `src/autentikasi/` | Pemeriksaan sesi, izin, dan token internal |
| `src/validasi/` | Validasi payload domain, dokumen, hasil AI, dan riwayat automasi |
| `src/repositori/` | Persistensi Prisma untuk entitas, hasil, tinjauan, dokumen, dan riwayat |
| `src/kecerdasan-buatan/analisis-kualifikasi.ts` | Prompt batas aman, panggilan provider, timeout, parsing dan validasi keluaran |
| `src/utilitas/ekspor-csv.ts` | Pengamanan nilai CSV dari formula spreadsheet |
| `prisma/schema.prisma`, `prisma/migrations/` | Model/relasi serta empat migrasi aditif/tercatat |
| `automasi/n8n/workflow/` | Tiga definisi workflow tanpa secret |
| `infrastruktur/skrip/` | Migrasi akun, backup, dan restore scratch |

Daftar alur, parameter, nilai keluaran, dan relasi file inti dijelaskan lebih lanjut pada [penjelasan source code](./09-penjelasan-source-code.md).

## Endpoint API terdaftar

| Method | Endpoint | Tujuan |
|---|---|---|
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Sesi aktif |
| POST | `/api/auth/change-password` | Ganti kata sandi |
| GET, POST | `/api/posisi-pekerjaan` | Daftar/buat posisi |
| GET, POST | `/api/pelamar` | Daftar/buat pelamar |
| GET, POST | `/api/lamaran` | Daftar/buat lamaran idempoten |
| POST | `/api/lamaran/:id/dokumen` | Unggah PDF privat |
| POST | `/api/evaluasi/proses` | Memulai proses evaluasi |
| GET, POST | `/api/evaluasi/hasil` | Membaca/menyimpan hasil terstruktur |
| GET, POST | `/api/tinjauan-hr` | Membaca/menyimpan tinjauan HR |
| GET, POST | `/api/automasi/riwayat` | Membaca/mencatat status automasi |
| POST | `/api/automasi/ulangi` | Retry terbatas |
| GET | `/api/automasi/lamaran/:id` | Konteks lamaran untuk n8n |
| GET | `/api/automasi/lamaran/:id/dokumen` | Unduh dokumen dengan token internal |
| POST | `/api/automasi/evaluasi-ai` | Service AI dengan token internal |
| GET | `/api/automasi/tinjauan/:idLamaran` | Verifikasi keputusan HR tersimpan |
| GET | `/api/kesehatan` | Health check dan koneksi database |
| POST | `/api/evaluate` | Alias kompatibilitas route evaluasi |
| GET, POST | `/api/users`; PATCH `/api/users/:id` | Manajemen akun |

Kontrak lengkap, otorisasi, payload, dan status HTTP ada di [dokumentasi API](./06-dokumentasi-api.md).

## Database dan migrasi

Database aplikasi berisi tabel:

`dokumen_pelamar`, `hasil_evaluasi`, `kriteria_evaluasi`, `lamaran`, `log_aktivitas`, `pelamar`, `pengguna`, `peran`, `posisi_pekerjaan`, `riwayat_automasi`, `tinjauan_hr`, `_prisma_migrations`.

Empat migrasi Prisma tercatat selesai:

1. `20260422120000_inisialisasi`
2. `20261129180000_persistensi_evaluasi`
3. `20261129200000_evaluasi_lengkap`
4. `20261130100000_catat_id_eksekusi_n8n`

Migrasi akun lokal tidak menghapus `.data`, tidak mengganti hash, dan dirancang idempoten. Tidak ada reset database maupun penghapusan volume.

## Workflow n8n

1. `Penerimaan Lamaran` — webhook, validasi, konteks lamaran, PDF, AI, persistensi hasil, pencatatan gagal.
2. `Penanganan Kesalahan Automasi` — Error Trigger dan pencatatan metadata/kode kesalahan aman.
3. `Pengiriman Notifikasi Keputusan HR (Test Sink)` — memeriksa keputusan HR yang sudah tersimpan dan menulis hasil sink lokal; tidak mengirim pesan nyata.

Ketiganya ada pada database n8n dan status `active=false`. Node dan koneksi lolos tes struktur JSON; eksekusi nyata belum diverifikasi. Workflow utama dibatasi retry aman; panggilan AI tidak diulang otomatis.

## Status container dan backup

| Service | Status saat validasi | Alamat |
|---|---|---|
| `aplikasi` | Healthy | `http://localhost:3000` |
| `basis-data` | Healthy | Internal `basis-data:5432` |
| `automasi` | Healthy | `http://localhost:5678` |
| `migrasi` | Berhasil, exit code 0 | Job satu kali |

`docker compose config --quiet` berhasil. PostgreSQL memiliki dua database. Backup PowerShell 5.1 tersimpan di area privat `%LOCALAPPDATA%\Seleva\cadangan`; restore scratch berhasil: 12 tabel aplikasi dan 4 migrasi valid, 180 tabel n8n serta 3 workflow, enam berkas volume n8n. Volume dokumen berisi nol file saat snapshot dan restore. Key n8n dilindungi DPAPI untuk akun Windows saat backup; salinan key terpisah yang dapat dipulihkan tetap diperlukan.

## Hasil pengujian

- Automated tests: **29 lulus, 0 gagal**.
- ESLint: lulus.
- TypeScript checking: lulus.
- Prisma schema validation: lulus.
- Dependency audit (`npm audit --audit-level=high`): **0 vulnerability**.
- Production build: lulus pada Node.js 24.11.1.
- Docker Compose validation, health check, migrasi dan tabel: lulus.
- Integrasi sintetis: login, otorisasi, posisi, pelamar, lamaran, idempotensi, upload PDF, retry maksimum tiga, tinjauan HR, dan status gagal tanpa sukses palsu: lulus.
- Browser: halaman login diuji pada 390, 768, dan 1440 px; tidak teramati overflow horizontal, console error, atau respons gagal. Akses dashboard tanpa sesi kembali ke login. Halaman workspace setelah login belum diuji visual.
- Workflow n8n: tiga JSON diimpor nonaktif dan lulus tes struktur; webhook terautentikasi belum dijalankan.
- AI: **belum diuji runtime** karena provider/model/key tidak dikonfigurasi.
- Backup/restore: lulus di lingkungan scratch terisolasi, bukan database utama.

Security review menemukan risiko formula injection pada ekspor CSV. Nilai formula-leading kini diawali apostrof dan dua tes regresi baru lulus. Ini bukan uji penetrasi/sertifikasi; pemindaian malware PDF, retensi data, pengukuran performa menyeluruh, dan penilaian deployment publik masih perlu dilakukan.

## Konfigurasi manual yang diperlukan

1. Buat owner n8n pada `http://localhost:5678/setup`.
2. Buat credential n8n **Header Auth** bernama `Token Internal Aplikasi`, nama header `X-Webhook-Token`, nilai dari environment backend `N8N_WEBHOOK_TOKEN`. Pasang pada node webhook/HTTP yang dicantumkan di [dokumentasi n8n](./08-automasi-n8n.md).
3. Atur `AI_PROVIDER_URL`, `AI_PROVIDER_API_KEY`, dan `AI_MODEL` secara lokal pada `.env`; jangan kirim secret melalui chat atau masukkan ke Git.
4. Jalankan uji end-to-end menggunakan CV sintetis; verifikasi autentikasi, JSON, idempotensi, penyimpanan, tinjauan HR dan skenario gagal.
5. Aktifkan workflow hanya setelah pengujian berhasil dan persetujuan operasional diberikan. Jangan mengaktifkan test sink sebagai pengiriman nyata.

## Kesiapan penggunaan

**Siap untuk pengembangan lokal dengan konfigurasi manual yang tersisa. Belum siap produksi/deployment**: workflow n8n sengaja nonaktif, owner dan credential belum dibuat, provider AI belum tersedia, halaman workspace browser dan E2E AI/n8n belum tervalidasi. Tidak ada credential atau data pelamar nyata yang dicantumkan. Tidak ada commit atau push.
