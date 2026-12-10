# 03. Struktur Folder (Seleva V2)

Struktur direktori dan berkas berikut mencerminkan susunan aktual **Sistem Evaluasi Pelamar Berbasis AI (Seleva V2)** setelah pembersihan dan standardisasi:

```text
.
├── automasi/
│   └── n8n/workflow/              # Definisi workflow JSON n8n (tanpa secret/token)
├── data-demonstrasi/              # Data sintetis & 3 CV PDF fiktif untuk demonstrasi
├── dokumentasi/                   # Dokumentasi lengkap Bahasa Indonesia & diagram
│   ├── README.md                  # Indeks terstruktur seluruh dokumentasi
│   ├── ROADMAP.md                 # Status 21 fase pengembangan V2
│   ├── panduan-demonstrasi.md     # Panduan presentasi 16 langkah & Q&A dosen
│   └── 01..22-*.md                # Dokumentasi teknis, DB, API, AI, n8n, pengujian, audit
├── infrastruktur/
│   ├── postgresql/                # Dockerfile & skrip inisialisasi role/DB PostgreSQL
│   └── skrip/                     # Migrasi akun JSON, backup PowerShell/Bash, & scratch restore
├── pengujian/                     # Suite unit test (node:test) & uji integrasi Docker
├── prisma/
│   ├── migrations/                # 4 migrasi SQL Prisma tercatat
│   ├── schema.prisma              # Model relasional & mapping tabel Bahasa Indonesia
│   └── seed.ts                    # Seed peran dasar sistem
├── public/                        # Aset statis Next.js (.gitkeep menjaga folder saat clone)
├── src/
│   ├── app/
│   │   ├── (workspace)/           # Halaman terproteksi: dashboard, evaluasi, ringkasan, pengaturan, users, bantuan
│   │   ├── api/                   # Route Handler API: auth, posisi, pelamar, lamaran, evaluasi, tinjauan, automasi, statistik, kesehatan
│   │   ├── forbidden/             # Halaman akses ditolak (403)
│   │   ├── ganti-password/        # Halaman wajib ganti kata sandi awal
│   │   └── login/                 # Halaman autentikasi pengguna
│   ├── autentikasi/               # Utilitas hash kata sandi, otorisasi API RBAC, & token automasi
│   ├── components/                # Komponen UI bersama (AppProvider, Sidebar, MainLayout, Modal)
│   ├── generated/                 # Hasil generate Prisma Client (di-ignore Git)
│   ├── kecerdasan-buatan/         # Integrasi Google Gemini API (endpoint OpenAI Chat Completions)
│   ├── konfigurasi/               # Koneksi singleton PrismaClient & adapter pg
│   ├── lib/                       # Manajemen sesi HMAC, izin role, & akun pengguna
│   ├── repositori/                # Lapisan akses PostgreSQL via Prisma untuk setiap entitas
│   ├── utilitas/                  # Pengamanan ekspor CSV (anti formula injection)
│   └── validasi/                  # Validator input API, berkas PDF, & keluaran JSON AI
├── .data/                         # Data akun legacy lokal (privat, di-ignore Git/Docker)
├── .env / .env.local              # Konfigurasi rahasia lokal (privat, di-ignore Git/Docker)
├── .env.example                   # Contoh variabel lingkungan aman tanpa rahasia
├── compose.yaml                   # Orkestrasi Docker Compose (basis-data, migrasi, aplikasi, automasi)
├── Dockerfile                     # Multi-stage build Node.js 24.11.1 (pembangun, migrator, runtime)
├── package.json & package-lock.json
├── prisma7.config.ts              # Konfigurasi Prisma 7
└── README.md                      # Panduan utama proyek & indeks dokumentasi
```

## Catatan Penataan

- Folder framework/konvensi (`src/app`, `public`, `prisma`, `route.ts`, `page.tsx`, `layout.tsx`) dipertahankan agar kompatibel dengan Next.js App Router, Prisma, dan `Dockerfile`.
- Folder sensitif atau cache lokal (`.data/`, `.next/`, `node_modules/`, `src/generated/`, `.env`, `.env.local`, `*.tsbuildinfo`) dikecualikan melalui `.gitignore` dan `.dockerignore`.
