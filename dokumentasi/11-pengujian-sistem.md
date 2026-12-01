# 11. Pengujian Sistem

## Hasil verifikasi terakhir

- **Unit tests (`npm test`):** **31/31 lulus** pada Node.js 24.11.1 (termasuk pengujian normalisasi URL Google Gemini, pembersihan JSON pagar markdown, validasi hasil evaluasi, validasi posisi/pelamar/lamaran/tinjauan/riwayat, formula injection CSV, migrasi akun, dan struktur workflow n8n).
- **ESLint (`npm run lint`), TypeScript (`npm run tipe`), Prisma schema (`npm run basis-data:validasi`), Docker Compose (`docker compose config --quiet`), dan `npm audit --audit-level=high` (0 kerentanan):** seluruhnya lulus.
- **Production build Node.js 24.11.1:** lulus.
- **Uji integrasi Docker sintetis (`npm run test:integrasi`):** lulus end-to-end dengan alur aktif n8n + Google Gemini API (`gemini-3.5-flash-lite`), mencakup autentikasi, otorisasi RBAC, pembuatan posisi, pelamar, lamaran idempoten, unggah PDF, deduplikasi hash, eksekusi webhook terautentikasi, penyimpanan hasil Gemini ke `hasil_evaluasi`, penolakan retry (`409`) pada evaluasi yang sudah `BERHASIL`, pencatatan `idEksekusiN8n`, dan tinjauan akhir HR.
- **Pengujian browser visual dan interaktif (Headless Chrome CDP):** diuji pada viewport desktop (`1440x900`) dan mobile (`390x844`) melintasi halaman `/login` (redirect sesi tidak sah), `/dashboard`, `/evaluasi` (tambah posisi + unggah CV + tunggu hasil PostgreSQL), `/ringkasan` (modal bukti evaluasi + simpan tinjauan HR), `/pengaturan`, `/users`, dan `/bantuan` dengan **0 horizontal overflow**, **0 runtime exception**, dan **0 console error**.
- **Backup dan pemulihan scratch (`cadangkan-basis-data.ps1` + `uji-pemulihan-scratch.ps1`):** lulus di container/volume terisolasi (12 tabel aplikasi, 4 migrasi Prisma, 180 tabel n8n, 3 workflow, 17 berkas volume n8n pulih tanpa menyentuh database atau volume utama).

## Menjalankan validasi pada Node 24

```powershell
docker build --target pembangun -t seleva-penguji:node24 .
docker run --rm --entrypoint npm seleva-penguji:node24 test
docker run --rm --entrypoint npm seleva-penguji:node24 run lint
docker run --rm --entrypoint npm seleva-penguji:node24 run tipe
docker run --rm --entrypoint npm seleva-penguji:node24 run basis-data:validasi
docker run --rm --entrypoint npm seleva-penguji:node24 audit --audit-level=high
docker compose run --rm --no-deps migrasi npm run test:integrasi
```

Tes integrasi membuat file PDF sintetis sementara pada volume dokumen; hapus berkas uji `KUNCI_DOKUMEN_UJI` yang dicetak di akhir skrip apabila tidak lagi dibutuhkan.
