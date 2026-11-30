# 06. Dokumentasi API

Semua endpoint merupakan Route Handler internal Next.js. Endpoint privat memakai cookie sesi `seleva_session` dan memeriksa izin di server. JSON error memakai field legacy `error` untuk kompatibilitas klien; field tersebut belum diterjemahkan. API internal n8n menggunakan `X-Webhook-Token`.

## Endpoint

| Method | Endpoint | Fungsi | Akses |
|---|---|---|---|
| POST | `/api/auth/login` | Autentikasi dan pembuatan sesi | Publik |
| POST | `/api/auth/logout` | Menghapus sesi | Sesi opsional |
| GET | `/api/auth/me` | Membaca pengguna aktif | Sesi |
| POST | `/api/auth/change-password` | Mengganti kata sandi | Sesi |
| GET, POST | `/api/posisi-pekerjaan` | Membaca posisi aktif / membuat posisi | `evaluation:view` atau `settings:view` / `users:manage` atau `evaluation:submit` |
| GET | `/api/statistik-dashboard` | Mengambil statistik metrik aktual PostgreSQL dan kesiapan sistem | `dashboard:view` |
| GET, POST | `/api/pelamar` | Membaca daftar / membuat pelamar secara idempoten | `summary:view` / `evaluation:submit` |
| GET, POST | `/api/lamaran` | Membaca daftar / membuat lamaran dengan `Idempotency-Key` | `summary:view` / `evaluation:submit` |
| POST | `/api/lamaran/:id/dokumen` | Mengunggah CV PDF privat | `evaluation:submit` |
| POST | `/api/evaluasi/proses` | Meluncurkan workflow n8n | `evaluation:submit` |
| GET | `/api/evaluasi/hasil` | Membaca hasil evaluasi | `summary:view` |
| POST | `/api/evaluasi/hasil` | Menyimpan hasil terstruktur dari workflow | Token automasi |
| GET, POST | `/api/tinjauan-hr` | Membaca tinjauan / menyimpan keputusan HR eksplisit | `summary:view` / `evaluation:submit` |
| GET | `/api/automasi/riwayat` | Membaca status automasi | `summary:view` |
| POST | `/api/automasi/riwayat` | Mencatat status dari workflow | Token automasi |
| POST | `/api/automasi/ulangi` | Menyiapkan dan mengirim ulang workflow gagal | `evaluation:submit` |
| GET | `/api/automasi/lamaran/:id` | Memberi konteks lamaran kepada n8n | Token automasi |
| GET | `/api/automasi/lamaran/:id/dokumen` | Mengunduh CV tervalidasi untuk n8n | Token automasi |
| POST | `/api/automasi/evaluasi-ai` | Memanggil layanan AI terkonfigurasi | Token automasi |
| GET | `/api/automasi/tinjauan/:idLamaran` | Memverifikasi keputusan HR tersimpan untuk sink notifikasi | Token automasi |
| GET | `/api/kesehatan` | Memeriksa koneksi database aplikasi | Publik |
| POST | `/api/evaluate` | Alias kompatibilitas evaluasi lama | `evaluation:submit` |
| GET, POST | `/api/users`; PATCH `/api/users/:id` | Mengelola akun legacy | `users:manage` |

Respons paginasi menerima `halaman` (default 1), `batas` (default 25, maksimum 100), dan `cari` (maksimum 120 karakter). Data pelamar, lamaran, hasil, tinjauan, serta riwayat menggunakan `Cache-Control: private, no-store`.

## Posisi, pelamar, dan lamaran

`POST /api/posisi-pekerjaan` menerima `{ "nama": "...", "uraian": "..." }`; permintaan maksimum 12 KB. Nama duplikat menghasilkan `409`.

`POST /api/pelamar` menerima `id` opsional (UUID stabil), `nama`, `alamatEmail`, dan `nomorTelepon`. Pengiriman ulang dengan ID dan data yang sama menghasilkan respons duplikat `200`; pemakaian ID yang sama untuk data berbeda ditolak.

`POST /api/lamaran` menerima `{ "idPelamar": "...", "idPosisi": "..." }` dan wajib menyertakan header `Idempotency-Key` 16–128 karakter. Kunci yang sama dan isi yang sama tidak menggandakan record. Kunci yang sama untuk lamaran berbeda menghasilkan `409`.

Unggah dokumen memakai `multipart/form-data` dengan field `cv_file`: hanya PDF, signature `%PDF-`, maksimum 4 MiB. File disimpan pada volume privat; database menyimpan metadata, ukuran, hash SHA-256, dan kunci berkas acak, bukan isi CV. Unduh CV untuk n8n memverifikasi hash dan ukuran.

## Evaluasi dan tinjauan HR

`POST /api/evaluasi/proses` menerima `{ "idLamaran": "UUID" }` dan `Idempotency-Key`. Permintaan membuat riwayat automasi dan memperbarui status lamaran dalam transaksi sebelum mengirim webhook. Workflow mengirim bukti kualifikasi terstruktur ke `/api/evaluasi/hasil`; skor atau keputusan otomatis tidak diterima. Timeout/penolakan webhook menghasilkan status gagal dan dapat dicoba ulang melalui `/api/automasi/ulangi`.

`POST /api/tinjauan-hr` menerima `{ "idLamaran": "UUID", "keputusan": "DITERIMA|DITOLAK|DITINJAU_ULANG", "catatan": "..." }`. Hanya pengguna berizin yang dapat menulis tinjauan; keputusan direkam bersama ID peninjau dan pembaruan status lamaran.

## Autentikasi internal dan respons

n8n mengirim header `X-Webhook-Token` pada route internal; API tidak mengembalikan token tersebut. Gunakan HTTPS untuk provider AI dan jangan masukkan credential ke workflow JSON.

Status umum: `400` untuk payload tidak valid, `401` untuk sesi/token tidak valid, `403` untuk izin, `404` untuk entitas tidak ditemukan, `409` untuk konflik/idempotensi/status, `413` untuk ukuran berlebih, `500` untuk kesalahan server, `502` untuk webhook tidak tersedia, `503` untuk konfigurasi belum lengkap, dan `504` untuk timeout. `GET /api/kesehatan` mengembalikan `200` jika PostgreSQL terhubung dan `503` jika tidak.

## Verifikasi

Uji integrasi Compose sintetis mencakup login, otorisasi, posisi, pelamar, lamaran, upload, deduplikasi, batas retry, tinjauan HR, dan pembacaan lamaran persisten. Pengujian menyatakan peluncuran gagal dengan benar karena webhook belum aktif; PDF sintetis perlu dibersihkan setelah uji. Eksekusi workflow AI, penyimpanan hasil melalui n8n, serta panggilan provider belum terverifikasi karena konfigurasi manual belum tersedia.
