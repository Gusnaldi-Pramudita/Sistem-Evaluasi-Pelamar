# 12. Panduan Instalasi

## Prasyarat

- Node.js `>=24.11.1 <25` sesuai Prisma 7.
- npm.
- n8n yang dapat diakses dari server aplikasi untuk evaluasi CV.

## Menjalankan lokal

Jalankan `npm ci` lalu `npm run dev`. `.env.local` harus berisi `INITIAL_ADMIN_USERNAME` dan `INITIAL_ADMIN_PASSWORD` yang kuat jika `.data/users.json` belum tersedia; gunakan rahasia lokal, jangan kredensial bawaan.

Buka `http://localhost:3000`. Jika memakai URL n8n selain nilai lokal default, ubah `N8N_WEBHOOK_URL` di `.env.local`. Atur `SESSION_SECRET` dengan nilai acak sekurang-kurangnya 32 karakter.

Jika berkas akun lama tersedia, akun dan hash-nya tetap dipakai. Data akun serta secret sesi lokal tersimpan di `.data/`; jangan menghapusnya untuk memperbarui source karena file tersebut memuat akun dan secret sesi. Evaluasi n8n tidak dapat dijalankan sampai n8n serta workflow/provider yang valid dikonfigurasi.
