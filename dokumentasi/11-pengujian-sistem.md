# 11. Pengujian Sistem

## Hasil verifikasi terakhir

Build produksi Node.js 24.11.1, TypeScript, lint, validasi schema Prisma, Compose config, dan audit dependency berhasil. Automated tests lulus **29/29** setelah penambahan tes formula injection CSV. Uji integrasi Docker sintetis lulus untuk autentikasi, otorisasi, CRUD posisi/pelamar/lamaran, idempotensi, unggah PDF, batas retry, dan tinjauan HR.

Browser memuat halaman login pada desktop, tablet, dan mobile tanpa overflow horizontal, error console, atau respons jaringan gagal yang teramati. Route dashboard tanpa sesi kembali ke login. Halaman workspace sesudah login belum diuji visual karena tidak ada kredensial HR yang diberikan untuk uji browser.

Backup dan restore scratch berhasil: 4 migrasi, 12 tabel aplikasi, 3 workflow, dan 180 tabel internal n8n pulih. Volume dokumen pada snapshot kosong. Ketiga workflow tetap nonaktif. Provider AI dan credential n8n belum dikonfigurasi, sehingga eksekusi workflow AI dan E2E browser lengkap **belum diuji**.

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

Tes integrasi membuat file PDF sintetis pada volume dokumen; hapus hanya kunci berkas uji yang dihasilkan setelah pemeriksaan.
