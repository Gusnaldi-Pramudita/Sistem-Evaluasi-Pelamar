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

## Runtime dan batasan

Docker Compose menjalankan aplikasi Next.js, PostgreSQL, dan n8n. Aplikasi dan n8n mempunyai health check sehat; migration Prisma dan verifikasi akun lama telah selesai. API pelamar/lamaran/hasil/tinjauan, repository, unggah PDF, penyimpanan evaluasi, retry, dan dashboard menggunakan basis data.

Workflow `Penerimaan Lamaran` dan `Penanganan Kesalahan Automasi` telah diimpor tetapi tetap nonaktif. Owner n8n, credential Header Auth, dan provider/model AI belum dikonfigurasi; pemanggilan/eksekusi workflow AI belum berhasil diuji. Backup/restore, E2E AI, dan pengujian persistensi setelah restart masih tertunda.

## Teknologi

Next.js App Router, React, TypeScript, Tailwind CSS, Prisma 7, PostgreSQL 18, Docker Compose, dan n8n. Lihat [teknologi yang digunakan](./04-teknologi-yang-digunakan.md), [API](./06-dokumentasi-api.md), [basis data](./05-basis-data.md), dan [n8n](./08-automasi-n8n.md).
