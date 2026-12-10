# 12. Panduan Instalasi (Seleva V2)

## Prasyarat

- **Docker Desktop** (Engine & Compose aktif, `docker` tersedia pada `PATH`).
- **Node.js `>=24.11.1 <25`** (tersedia otomatis di dalam image Docker `node:24.11.1-bookworm-slim`).
- **DBeaver** di Windows untuk inspeksi PostgreSQL lokal (`127.0.0.1:5432`).
- API key **Google Gemini API** untuk layanan AI.

## Menjalankan Seleva V2 dengan Docker Compose

1. Salin `.env.example` menjadi `.env`, lalu isi seluruh password basis data, `SESSION_SECRET`, `N8N_ENCRYPTION_KEY`, dan `N8N_WEBHOOK_TOKEN` dengan nilai acak kuat.
2. Tambahkan konfigurasi **Google Gemini API** pada `.env`:
   ```env
   AI_PROVIDER_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
   AI_PROVIDER_API_KEY=<api_key_gemini_anda>
   AI_MODEL=gemini-3.5-flash-lite
   ```
3. Pertahankan `.data/` dan `.env.local` bila sudah tersedia; migrasi akun ke PostgreSQL berjalan otomatis dan idempoten pada service `migrasi`.
4. Validasi konfigurasi dan jalankan seluruh container:
   ```powershell
   docker compose config --quiet
   docker compose up -d --build
   docker compose ps -a
   ```
5. Buka layanan lokal:
   - Aplikasi Seleva V2: `http://localhost:3000`
   - Editor n8n: `http://localhost:5678`
   - PostgreSQL (via DBeaver): `127.0.0.1:5432` (database `evaluasi_pelamar` dan `automasi_n8n`).

> Jangan menghapus volume Docker (`volume-basis-data`, `volume-automasi`, `volume-dokumen-pelamar`), `.data/`, ataupun `.env.local`. Rincian setup n8n tersedia di [08-automasi-n8n.md](./08-automasi-n8n.md).
