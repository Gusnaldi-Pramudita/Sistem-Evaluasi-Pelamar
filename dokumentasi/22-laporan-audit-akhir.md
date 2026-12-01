# 22. Laporan Audit Akhir Seleva V2

**Tanggal verifikasi:** 1 Desember 2026  
**Branch:** `pengembangan/sistem-evaluasi-pelamar-v2`  
**Status Rilis:** **Release Freeze — Siap Demonstrasi Lokal**  
**Kesimpulan:** Seluruh stack lokal **aplikasi Next.js, PostgreSQL, n8n, DBeaver, dan Google Gemini API (`gemini-3.5-flash-lite`)** berjalan sehat, terintegrasi secara end-to-end, dan **siap untuk demonstrasi lokal**. Deployment ke jaringan publik dan kanal notifikasi eksternal nyata bukan merupakan bagian dari rilis ini. Tidak ada commit atau push yang dilakukan tanpa persetujuan.

## Ringkasan arsitektur

- **Aplikasi:** Next.js App Router (`16.4.6`), TypeScript, React (`19.2.8`), Prisma (`7.10.1`) dengan adapter `pg`; Docker image memakai `Node.js 24.11.1`.
- **Database:** PostgreSQL `18.2` Alpine pada service `basis-data`; database aplikasi `evaluasi_pelamar` dan database n8n `automasi_n8n` menggunakan role terpisah dengan isolasi hak akses `REVOKE CONNECT`. Dipublikasikan khusus ke `127.0.0.1:5432` untuk pemeriksaan melalui DBeaver.
- **Automasi:** n8n `2.49.8` pada service `automasi`; komunikasi internal menggunakan hostname Compose (`aplikasi:3000`, `automasi:5678`, `basis-data:5432`).
- **Dokumen:** PDF disimpan secara privat pada volume `volume-dokumen-pelamar`; PostgreSQL menyimpan metadata, ukuran, hash SHA-256, dan kunci berkas.
- **AI:** Server-side HTTPS `fetch` ke **Google Gemini API** (`https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`, model `gemini-3.5-flash-lite`) dengan batas waktu 30 detik/percobaan, penanganan `429` (`BATAS_LAJU`), dan retry terbatas maksimal 2 kali.
- **Jaringan:** Aplikasi (`127.0.0.1:3000`), editor n8n (`127.0.0.1:5678`), dan PostgreSQL (`127.0.0.1:5432`) hanya terikat ke antarmuka loopback host.

## Status container dan koneksi

| Service | Status | Alamat / Port |
|---|---|---|
| `aplikasi` | Up (healthy) | `http://127.0.0.1:3000` |
| `basis-data` | Up (healthy) | `127.0.0.1:5432` (internal `basis-data:5432`) |
| `automasi` | Up (healthy) | `http://127.0.0.1:5678` |
| `migrasi` | Exited (0) | Job migrasi Prisma & akun |

Koneksi DBeaver ke `evaluasi_pelamar` melalui `127.0.0.1:5432` telah diverifikasi secara manual oleh pengguna dan seluruh 12 tabel terbaca.

## Workflow n8n

1. `Penerimaan Lamaran` — **Aktif (`active=true`)**. Terhubung ke credential Header Auth `Token Internal Aplikasi` (`X-Webhook-Token`), dilengkapi `webhookId` persisten untuk `/webhook/evaluasi-cv`, validasi UUID/korelasi/idempotensi, pengunduhan PDF terautentikasi, ekstraksi teks PDF, pemanggilan `/api/automasi/evaluasi-ai`, validasi JSON terstruktur, penyimpanan ke `/api/evaluasi/hasil`, serta fallback error handler `Susun Status Kegagalan`.
2. `Penanganan Kesalahan Automasi` — **Aktif (`active=true`)**. Error Trigger yang mencatat kegagalan dengan metadata aman tanpa payload CV.
3. `Pengiriman Notifikasi Keputusan HR (Test Sink)` — **Nonaktif (`active=false`)**. Hanya memverifikasi keputusan HR tersimpan pada sink uji lokal tanpa mengirim email/pesan nyata.

## Hasil pengujian terakhir

- **Unit tests (`npm test`, Node 24.11.1):** **31/31 lulus, 0 gagal**.
- **ESLint (`npm run lint`) & TypeScript (`npm run tipe`):** **Lulus**.
- **Prisma schema validation (`npm run basis-data:validasi`):** **Lulus**.
- **Dependency audit (`npm audit --audit-level=high`):** **0 kerentanan** (advisory `cross-spawn` `GHSA-ghv9-86vm-4v8m` ditutup melalui override `^7.1.2`).
- **Production build Node.js 24.11.1 & `docker compose config --quiet`:** **Lulus**.
- **Uji integrasi Docker aktif (`npm run test:integrasi`) & E2E Google Gemini:** **Lulus** — verifikasi login, RBAC, posisi, pelamar, lamaran idempoten, upload PDF, deduplikasi SHA-256, webhook terautentikasi (`403` tanpa token, `202` dengan token), ekstraksi PDF n8n, panggilan Gemini `gemini-3.5-flash-lite`, penyimpanan ke `hasil_evaluasi`, pembaruan `riwayat_automasi` + `idEksekusiN8n`, penolakan retry (`409`) setelah `BERHASIL`, tinjauan HR (`DITERIMA`), statistik dashboard, dan `log_aktivitas`.
- **Uji visual & interaktif browser (Headless Chrome CDP):** **Lulus** pada `/login`, `/dashboard`, `/evaluasi`, `/ringkasan` (+ modal bukti & tinjauan HR), `/pengaturan`, `/users`, dan `/bantuan` (desktop `1440x900` dan mobile `390x844`) dengan **0 horizontal overflow**, **0 runtime exception**, dan **0 console error**.
- **Backup & restore scratch (`cadangkan-basis-data.ps1` + `uji-pemulihan-scratch.ps1`):** **Lulus** pada container/volume scratch terisolasi (12 tabel aplikasi, 4 migrasi, 180 tabel n8n, 3 workflow, 17 berkas n8n pulih).

## Batas keamanan, ruang lingkup rilis, & catatan operasional

- **Ruang lingkup rilis:** Sistem ini berstatus **siap demonstrasi lokal** melalui loopback host (`127.0.0.1`). **Deployment publik** (internet/reverse-proxy publik) serta **kanal notifikasi eksternal** (email/WhatsApp/Slack produksi) tidak termasuk dalam rilis ini (`Pengiriman Notifikasi Keputusan HR (Test Sink)` sengaja dipertahankan nonaktif).
- **Kebijakan AI:** AI hanya menyajikan fakta eksplisit dari CV, aspek verifikasi, informasi yang belum tersedia, ringkasan, serta pertanyaan wawancara — tanpa skor, pemeringkatan, atau keputusan ketenagakerjaan otomatis. Keputusan akhir tetap berada di tangan HR.
- **Kerahasiaan kredensial & data:** Nilai `.env`, `.env.local`, `.data/`, API key Gemini, dan kunci enkripsi n8n tidak disimpan di Git atau Docker image. Seluruh berkas demonstrasi pada `data-demonstrasi/` (posisi `IT Support` & `Network Engineer`, 3 profil fiktif, dan 3 berkas CV PDF) bersifat sintetis.
- **Referensi lengkap:** 11 diagram arsitektur & alur pada [02-arsitektur-sistem.md](./02-arsitektur-sistem.md), [05-basis-data.md](./05-basis-data.md), dan [08-automasi-n8n.md](./08-automasi-n8n.md); dokumentasi source code pada [09-penjelasan-source-code.md](./09-penjelasan-source-code.md); serta 11 kategori pengujian aktual pada [11-pengujian-sistem.md](./11-pengujian-sistem.md).
