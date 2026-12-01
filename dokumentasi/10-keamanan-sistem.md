# 10. Keamanan Sistem

## Kontrol yang diverifikasi

- Sesi menggunakan HMAC-SHA-256, cookie HttpOnly/SameSite, dan `Secure` pada production; password memakai scrypt.
- Otorisasi diperiksa server-side untuk API dan halaman. Uji integrasi sintetis memverifikasi login, larangan akses tanpa sesi, dan penolakan role yang tidak berwenang.
- PostgreSQL dipublikasikan hanya pada loopback host (`127.0.0.1:5432:5432`) untuk DBeaver; aplikasi (`127.0.0.1:3000`) dan n8n (`127.0.0.1:5678`) juga hanya bind ke loopback. Role migrator, aplikasi, dan n8n terpisah.
- CV dibatasi 4 MiB, divalidasi sebagai PDF, disimpan pada volume privat; route internal pengunduhan memerlukan token automasi.
- n8n tidak menyimpan execution payload sukses/error; credential `Token Internal Aplikasi` (`X-Webhook-Token`) dikelola terenkripsi di database n8n dan tidak disertakan dalam JSON workflow atau snapshot `.env`.
- CSV export menambahkan apostrof untuk nilai yang diawali formula spreadsheet (termasuk setelah whitespace/control) sebelum melakukan quoting. Dua tes regresi menutup kasus langsung dan awalan whitespace/control.
- `npm audit --audit-level=high` melaporkan **0 kerentanan** setelah penambahan override terarah `"cross-spawn": "^7.1.2"` pada `package.json` untuk menutup advisory `GHSA-ghv9-86vm-4v8m`.

## Temuan dan batas audit

Security review menemukan risiko formula injection pada CSV yang telah diperbaiki pada `src/utilitas/ekspor-csv.ts`, serta kerentanan `cross-spawn` (`GHSA-ghv9-86vm-4v8m`) yang telah ditutup melalui `overrides`. Review kode bukan sertifikasi keamanan; pemindaian malware PDF, rate limiting per-IP tingkat lanjut, kebijakan retensi data otomatis, dan uji penetrasi publik berada di luar cakupan lokal.

Owner n8n, credential Header Auth aktif, workflow `Penerimaan Lamaran` & `Penanganan Kesalahan Automasi`, serta integrasi Google Gemini API telah dikonfigurasi dan diuji pada lingkungan lokal. Jangan membuka editor n8n atau PostgreSQL ke jaringan publik.
