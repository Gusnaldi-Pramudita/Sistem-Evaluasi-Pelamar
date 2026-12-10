# 14. Panduan Deployment & Batasan Rilis (Seleva V2)

## Status Rilis Saat Ini

**Seleva V2** berstatus **Release Freeze — Siap Demonstrasi Lokal** pada host melalui antarmuka loopback (`127.0.0.1:3000`, `127.0.0.1:5678`, `127.0.0.1:5432`). Seluruh data, dokumen CV PDF, serta basis data PostgreSQL aplikasi dan n8n disimpan pada named Docker volumes persisten.

**Batasan rilis lokal:**
- **Deployment publik** (akses internet langsung dengan reverse proxy TLS publik, domain produksi, dan hardening firewall eksternal) **tidak menjadi bagian dari rilis ini**.
- **Kanal notifikasi eksternal nyata** (email/WhatsApp/Slack produksi) **belum diaktifkan**; workflow `Pengiriman Notifikasi Keputusan HR (Test Sink)` sengaja dipertahankan nonaktif.

## Daftar Periksa Apabila Kelak Dideploy ke Lingkungan Produksi Publik

1. Pasang reverse proxy HTTPS (TLS) dengan domain resmi serta matikan publikasi port PostgreSQL (`5432`) dan editor n8n (`5678`) ke jaringan luar.
2. Pastikan seluruh rahasia (`.env`, `SESSION_SECRET`, `N8N_ENCRYPTION_KEY`, `N8N_WEBHOOK_TOKEN`, dan `AI_PROVIDER_API_KEY`) dikelola melalui secret manager produksi dan tidak pernah masuk ke image atau Git.
3. Tambahkan pemindaian antivirus/malware untuk unggahan PDF, rate limiting per-IP, rotasi backup terenkripsi ke penyimpanan eksternal, serta kebijakan retensi data pelamar sesuai regulasi privasi.
4. Gunakan `npm run lint`, `npm run tipe`, `npm test`, dan `docker compose build` menggunakan image produksi Node.js `24.11.1`.
