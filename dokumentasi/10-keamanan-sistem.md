# 10. Keamanan Sistem

## Kontrol yang diverifikasi

- Sesi menggunakan HMAC-SHA-256, cookie HttpOnly/SameSite, dan `Secure` pada production; password memakai scrypt.
- Otorisasi diperiksa server-side untuk API dan halaman. Uji integrasi sintetis memverifikasi login, larangan akses tanpa sesi, dan penolakan role yang tidak berwenang.
- PostgreSQL tidak mempublikasikan port host; port aplikasi dan n8n hanya bind ke loopback. Role migrator, aplikasi, dan n8n terpisah.
- CV dibatasi 4 MiB, divalidasi sebagai PDF, disimpan pada volume privat; route internal pengunduhan memerlukan token automasi.
- n8n tidak menyimpan execution payload sukses/error; credential dan key tidak disertakan dalam JSON workflow atau snapshot `.env`.
- CSV export menambahkan apostrof untuk nilai yang diawali formula spreadsheet (termasuk setelah whitespace/control) sebelum melakukan quoting. Dua tes regresi menutup kasus langsung dan awalan whitespace/control.
- `npm audit --audit-level=high` melaporkan 0 kerentanan pada pengujian ini.

## Temuan dan batas audit

Security review menemukan risiko formula injection pada CSV, yang telah diperbaiki pada `src/utilitas/ekspor-csv.ts` dan diuji. Review kode bukan sertifikasi keamanan. Pemindaian malware PDF, rate limiting khusus, kebijakan retensi data pelamar, penilaian deployment publik, dan uji penetrasi tidak dilakukan.

Instance n8n masih pada setup owner (`/setup`) dan seluruh workflow nonaktif. Token webhook belum dibuat sebagai credential n8n; konfigurasi AI juga kosong. Karena itu autentikasi workflow aktif, akses provider, pengelolaan key pada deployment nyata, dan interaksi antarsistem produksi belum dapat diverifikasi. Jangan membuka editor n8n atau PostgreSQL ke jaringan publik.
