# 01. Gambaran Umum Sistem

## Tujuan

Seleva membantu HR mengelola pelamar dan meninjau bukti kualifikasi yang tersedia dalam CV. Analisis AI hanya mengekstrak informasi dan menyusun bukti yang terkait dengan posisi. Sistem tidak memberi skor, peringkat, rekomendasi seleksi, atau keputusan penerimaan/penolakan otomatis.

## Alur utama

1. Pengguna berizin mengelola posisi dan mengirim data pelamar melalui API.
2. Aplikasi menyimpan lamaran, metadata, dan CV PDF privat ke PostgreSQL serta volume dokumen.
3. Aplikasi mencatat status/idempotensi, lalu mengirim permintaan ke webhook n8n.
4. Workflow mengambil konteks lamaran dan CV secara terautentikasi, mengekstrak teks PDF, memanggil layanan AI, memvalidasi JSON, dan menyimpan hasil melalui API internal.
5. HR meninjau bukti dan menyimpan keputusan secara eksplisit; dashboard membaca ulang data persisten.

```mermaid
flowchart LR
  HR[HR berwenang] --> A[Aplikasi Next.js]
  A --> DB[(PostgreSQL: evaluasi_pelamar)]
  A --> DOC[(Volume dokumen privat)]
  A --> N[n8n]
  N --> A
  N --> AI[Layanan AI terkonfigurasi]
  A --> HR
```

## Runtime dan status verifikasi

Docker Compose menjalankan aplikasi Next.js (`Node.js 24.11.1`), PostgreSQL `18.2`, dan n8n `2.49.8` dengan status sehat. Empat migrasi Prisma, akun lokal, akses DBeaver (`127.0.0.1:5432`), workflow `Penerimaan Lamaran` dan `Penanganan Kesalahan Automasi`, integrasi **Google Gemini API (`gemini-3.5-flash-lite`)**, serta seluruh alur end-to-end (upload PDF sintetis → ekstraksi n8n → analisis Gemini → penyimpanan PostgreSQL → dashboard aktual → tinjauan HR) telah diuji dan terverifikasi. Workflow `Pengiriman Notifikasi Keputusan HR (Test Sink)` sengaja dibiarkan nonaktif.

## Teknologi

Next.js App Router, React, TypeScript, Tailwind CSS, Prisma 7, PostgreSQL 18, Docker Compose, dan n8n. Lihat [teknologi yang digunakan](./04-teknologi-yang-digunakan.md), [API](./06-dokumentasi-api.md), [basis data](./05-basis-data.md), dan [n8n](./08-automasi-n8n.md).
