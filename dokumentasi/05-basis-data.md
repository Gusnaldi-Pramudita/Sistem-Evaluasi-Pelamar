# 05. Basis Data

## Teknologi dan status runtime

PostgreSQL 18.2 Alpine dan Prisma 7.10.1 digunakan melalui adapter `pg`. Schema ada di `prisma/schema.prisma`; konfigurasi berada di `prisma7.config.ts`. Empat migration tercatat berhasil pada PostgreSQL aktif, termasuk migration aditif `catat_id_eksekusi_n8n`. Database aplikasi `evaluasi_pelamar` berisi 11 tabel domain dan tabel Prisma `_prisma_migrations`. Database n8n `automasi_n8n` terpisah dan berisi schema internal n8n.

Login PostgreSQL aplikasi (`evaluasi_aplikasi`), migrator (`evaluasi_migrator`), dan n8n (`automasi_n8n`) terpisah; role runtime bukan superuser. PostgreSQL tidak mempublikasikan port ke host. Volume database persisten.

## Entitas dan relasi

Schema memiliki primary key UUID, foreign key, unique constraints, indeks pencarian/status, timestamp `timestamptz`, serta enum status Bahasa Indonesia:

- `peran` dan `pengguna`: autentikasi dan izin.
- `pelamar`, `posisi_pekerjaan`, `lamaran`: entitas proses rekrutmen.
- `dokumen_pelamar`: metadata file privat yang tersimpan di volume terpisah.
- `kriteria_evaluasi`, `hasil_evaluasi`: kebutuhan posisi dan bukti AI tanpa skor/ranking.
- `tinjauan_hr`: keputusan dan catatan HR yang berwenang.
- `riwayat_automasi`: status, korelasi, idempotensi, dan jumlah percobaan.
- `log_aktivitas`: catatan perubahan.

```mermaid
erDiagram
  PERAN ||--o{ PENGGUNA : memiliki
  PENGGUNA ||--o{ TINJAUAN_HR : meninjau
  PENGGUNA ||--o{ LOG_AKTIVITAS : melakukan
  PELAMAR ||--o{ LAMARAN : mengajukan
  POSISI_PEKERJAAN ||--o{ LAMARAN : menerima
  POSISI_PEKERJAAN ||--o{ KRITERIA_EVALUASI : menetapkan
  LAMARAN ||--o{ DOKUMEN_PELAMAR : melampirkan
  LAMARAN ||--o{ HASIL_EVALUASI : menghasilkan
  LAMARAN ||--o{ TINJAUAN_HR : ditinjau
  LAMARAN ||--o{ RIWAYAT_AUTOMASI : memicu
```

Nilai `@@map`/`@map` menamai tabel dan kolom PostgreSQL dalam Bahasa Indonesia. Kolom/nama teknis yang diperlukan oleh Prisma atau framework tetap mengikuti kontrak tool.

## Migrasi akun `.data`

`infrastruktur/skrip/migrasi-pengguna.ts` membaca `.data/users.json` secara read-only. Validator memeriksa UUID, role, izin, tanggal, duplikasi, serta format hash scrypt. Transaksi mempertahankan identifier, role, izin, dan hash lama; menolak benturan; tidak mengubah hash atau menghapus file sumber.

Migrasi akun telah dijalankan dan diverifikasi: tidak ada akun baru pada pengulangan, satu akun tetap tersimpan, dan sumber `.data/` tetap ada. Jangan memindahkan, menghapus, atau mengubah `.data/`/`.env.local` sebelum strategi backup dan pemulihan disetujui. Nilai hash dan kredensial tidak ditampilkan dalam dokumentasi.

## Validasi dan operasi

- `npm run basis-data:validasi`, `npm run basis-data:generate`, serta TypeScript check lulus.
- Migration Prisma dijalankan terhadap PostgreSQL aktif; tidak ada reset database atau penghapusan volume.
- Seed membuat role sistem, bukan pelamar atau hasil evaluasi dummy.
- Backup dan restore telah diuji pada resource scratch: ke-4 migration valid, semua tabel dipulihkan, dan tiga workflow ada pada database n8n. Volume dokumen aktif kosong pada waktu snapshot; detail ada di [panduan backup dan recovery](./21-backup-dan-recovery.md).
- Keputusan akhir dicatat oleh HR; AI tidak memberi keputusan penerimaan/penolakan.
