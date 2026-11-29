# 03. Struktur Folder

```text
.
├── dokumentasi/               # Dokumentasi teknis berbahasa Indonesia
├── public/                    # Aset statis bawaan Next.js
├── src/
│   ├── app/                   # App Router: halaman dan Route Handler
│   │   ├── (workspace)/       # Grup route; nama grup tidak menjadi segmen URL
│   │   ├── api/               # Endpoint API internal
│   │   ├── login/
│   │   └── ganti-password/
│   ├── components/            # Komponen antarmuka bersama
│   └── lib/                   # Autentikasi, izin, dan penyimpanan akun
├── package.json               # Dependensi dan perintah proyek
└── konfigurasi Next.js/TS/ESLint/Tailwind
```

`src`, `app`, `public`, nama file khusus seperti `page.tsx`, `layout.tsx`, `route.ts`, serta berkas konfigurasi dipertahankan karena merupakan konvensi toolchain. Nama domain halaman yang sudah berbahasa Indonesia seperti `evaluasi`, `ringkasan`, `pengaturan`, dan `bantuan` dipertahankan. Nama teknis lama seperti `users`, `evaluate`, dan beberapa nama komponen masih ada; jangan menggantinya tanpa memperbarui semua referensi dan kontrak. Endpoint evaluasi baru yang berbahasa Indonesia telah ditambahkan sebagai alias.

Untuk aturan Next.js versi yang digunakan, struktur App Router dan nama file konvensi tersebut merujuk panduan paket Next.js terpasang, bukan asumsi dari versi lain.
