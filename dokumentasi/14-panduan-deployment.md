# 14. Panduan Deployment

## Status kesiapan

Aplikasi saat ini belum siap untuk deployment multi-instance/produksi yang menyimpan data kandidat: akun menggunakan file system lokal dan hasil evaluasi/kandidat tidak disimpan permanen. Jangan menempatkan beberapa instance di belakang load balancer dengan penyimpanan JSON ini.

## Sebelum deployment nyata

- Ganti penyimpanan akun dengan database persisten bersama dan buat migrasi yang mempertahankan data.
- Tentukan penyimpanan aman serta kebijakan retensi dokumen dan hasil.
- Atur `SESSION_SECRET` kuat (minimal 32 karakter) di secret manager platform.
- Konfigurasi `N8N_WEBHOOK_URL` ke endpoint HTTPS yang terlindungi.
- Ganti kredensial awal dan verifikasi izin/role.
- Terapkan logging, backup, pemantauan, pembatasan laju, dan proses pemulihan.

## Build

```powershell
npm run lint
npm run build
npm run start
```

Build yang berhasil tidak dengan sendirinya mengatasi keterbatasan persistensi dan privasi tersebut.
