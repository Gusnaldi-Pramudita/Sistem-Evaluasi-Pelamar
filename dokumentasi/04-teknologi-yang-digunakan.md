# 04. Teknologi yang Digunakan

| Teknologi | Peran |
|---|---|
| Next.js 16.4.6 (App Router) | Routing halaman, layout, dan Route Handler API |
| React 19.2.8 | Antarmuka dan state sisi klien |
| TypeScript 5 | Pemeriksaan tipe statis aplikasi |
| Tailwind CSS 4 | Gaya antarmuka responsif |
| Lucide React | Ikon antarmuka |
| Node.js `>=24.11.1 <25` | Runtime produksi (Docker image `node:24.11.1-bookworm-slim`) |
| PostgreSQL 18.2 Alpine | Basis data relasional aplikasi (`evaluasi_pelamar`) dan n8n (`automasi_n8n`) |
| Prisma ORM 7.10.1 (`@prisma/adapter-pg`) | Pemodelan schema, migrasi terstruktur, dan query type-safe |
| n8n 2.49.8 Self-Hosted | Orkestrasi workflow webhook, ekstraksi teks PDF, panggilan AI, dan error handling |
| Google Gemini API (`gemini-3.5-flash-lite`) | Ekstraksi bukti kualifikasi terstruktur melalui endpoint kompatibel OpenAI Chat Completions (`fetch` server-side) |
| Docker & Docker Compose | Isolasi container (`aplikasi`, `basis-data`, `migrasi`, `automasi`), jaringan internal, dan volume persisten |
| Node.js `node:crypto` (`scrypt`, HMAC-SHA-256) | Hashing kata sandi dan token sesi cookie `HttpOnly` |
| Node.js `node:test` + `tsx` | Pengujian unit dan integrasi sintetis |
| ESLint 9 | Pemeriksaan kualitas dan aturan React/Next.js |

Versi persis mengikuti `package.json`, `package-lock.json`, `Dockerfile`, dan `compose.yaml`.
