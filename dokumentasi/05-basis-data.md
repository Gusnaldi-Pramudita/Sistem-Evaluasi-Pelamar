# 05. Basis Data

## Teknologi dan status runtime

PostgreSQL 18.2 Alpine dan Prisma 7.10.1 digunakan melalui adapter `pg`. Schema ada di `prisma/schema.prisma`; konfigurasi berada di `prisma7.config.ts`. Empat migration tercatat berhasil pada PostgreSQL aktif, termasuk migration aditif `catat_id_eksekusi_n8n`. Database aplikasi `evaluasi_pelamar` berisi 11 tabel domain dan tabel Prisma `_prisma_migrations`. Database n8n `automasi_n8n` terpisah dan berisi schema internal n8n.

Login PostgreSQL aplikasi (`evaluasi_aplikasi`), migrator (`evaluasi_migrator`), dan n8n (`automasi_n8n`) terpisah; role runtime bukan superuser. Port PostgreSQL dipublikasikan khusus pada loopback host (`127.0.0.1:5432:5432`) agar dapat diakses dari DBeaver di Windows tanpa mengekspos database ke jaringan publik. Volume database persisten (`volume-basis-data`).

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

## Panduan Koneksi DBeaver (Windows)

PostgreSQL berjalan di dalam container `basis-data` dan hanya dibuka pada antarmuka lokal `127.0.0.1:5432` sehingga aman untuk pemeriksaan menggunakan DBeaver di Windows.

### 1. Parameter Koneksi Database Aplikasi (`evaluasi_pelamar`)

1. Buka **DBeaver** → klik **New Database Connection** → pilih **PostgreSQL** → **Next**.
2. Isi tab **Main**:
   - **Host**: `127.0.0.1`
   - **Port**: `5432` (atau port host aktual di `compose.yaml`)
   - **Database**: `evaluasi_pelamar` (atau nilai `APP_DB_NAME` di `.env`)
   - **Username**: `evaluasi_aplikasi` (atau nilai `APP_DB_USER` di `.env`)
   - **Password**: nilai `APP_DB_PASSWORD` dari file `.env` lokal
3. Klik **Test Connection** (unduh driver PostgreSQL JDBC jika diminta) lalu klik **Finish**.

### 2. Parameter Koneksi Database n8n (`automasi_n8n`)

1. Buat koneksi PostgreSQL baru di DBeaver.
2. Isi tab **Main**:
   - **Host**: `127.0.0.1`
   - **Port**: `5432`
   - **Database**: `automasi_n8n` (atau nilai `N8N_DB_NAME` di `.env`)
   - **Username**: `automasi_n8n` (atau nilai `N8N_DB_USER` di `.env`)
   - **Password**: nilai `N8N_DB_PASSWORD` dari file `.env` lokal
3. Klik **Test Connection** → **Finish**.

> **Catatan keamanan:** Gunakan hak akses aplikasi (`evaluasi_aplikasi`) atau n8n (`automasi_n8n`) sesuai database masing-masing. Pembatasan `REVOKE CONNECT` mencegah akun aplikasi membuka database n8n maupun sebaliknya. Jangan membagikan file `.env` atau kata sandi saat presentasi.

### 3. Melihat Tabel, Foreign Key, Query, dan ERD di DBeaver

- **Melihat daftar tabel**: pada panel kiri **Database Navigator**, perluas koneksi `evaluasi_pelamar` → **Schemas** → **public** → **Tables**. Seluruh 11 tabel domain (`peran`, `pengguna`, `pelamar`, `posisi_pekerjaan`, `lamaran`, `dokumen_pelamar`, `kriteria_evaluasi`, `hasil_evaluasi`, `tinjauan_hr`, `riwayat_automasi`, `log_aktivitas`) serta `_prisma_migrations` akan tampil.
- **Melihat data dan foreign key**: klik ganda salah satu tabel (misalnya `lamaran`), lalu buka tab **Data** untuk isi baris, atau tab **Properties** → **Foreign Keys** / **Constraints** untuk melihat relasi kunci asing ke `pelamar` dan `posisi_pekerjaan`.
- **Melihat ERD otomatis**: klik kanan node **public** → **Tables** → pilih **View Diagram** (atau buka tab **ER Diagram** saat memilih schema `public`). DBeaver menampilkan diagram relasi antar-tabel beserta garis foreign key.
- **Menjalankan query SQL**: tekan `Ctrl+]` (atau klik menu **SQL Editor** → **New SQL Script**), lalu jalankan contoh query berikut:

```sql
SELECT l.id, p.nama AS nama_pelamar, pos.nama AS posisi, l.status, l.dikirim_pada
FROM lamaran l
JOIN pelamar p ON p.id = l.id_pelamar
JOIN posisi_pekerjaan pos ON pos.id = l.id_posisi
ORDER BY l.dikirim_pada DESC;
```
