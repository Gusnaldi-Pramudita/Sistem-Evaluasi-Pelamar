# 18. Laporan Pembersihan Project

Tanggal pemeriksaan: 29 November 2026.

## Ringkasan audit

Pemeriksaan mencakup source `src/`, aset `public/`, konfigurasi root, dependency dan lockfile, referensi Vercel, variabel environment yang dirujuk kode, dokumentasi, serta metadata folder lokal. Nilai `.env.local` dan isi data `.data/` tidak dibaca atau dicatat.

Tidak ditemukan integrasi SDK/layanan Vercel, `vercel.json`, `.vercelignore`, workflow GitHub Actions untuk Vercel, Vercel Analytics/Speed Insights, atau layanan Vercel Blob/KV/Postgres. Integrasi AI terjadi melalui webhook n8n; tidak ada SDK AI, database, atau berkas workflow n8n dalam repository.

## File dan folder yang dihapus

| Target | Alasan |
|---|---|
| `.vercel/` (`project.json`, `README.txt`) | Metadata project lokal; tidak menghapus atau mengakses project/deployment daring |
| `src/components/SubmitLoadingOverlay.tsx` | Tidak memiliki import atau pemanggil di source |
| `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg` | Aset starter bawaan yang tidak dirujuk source, stylesheet, atau dokumentasi |
| `.next/` | Cache dan hasil build lokal; telah dihapus setelah smoke test |
| `tsconfig.tsbuildinfo` | Cache incremental TypeScript; telah dihapus setelah pemeriksaan tipe |

Tidak ada file data pelamar atau akun yang dihapus. Tidak ada source API, komponen aktif, atau dependency langsung yang dihapus.

## Dependency

Audit awal menemukan 12 kerentanan dependency, termasuk satu kerentanan critical pada Next.js 16.3.4. Next.js dan `eslint-config-next` diperbarui ke 16.4.6; `npm audit fix` tanpa `--force` memperbarui dependency yang kompatibel. Hasil akhir `npm audit`: **0 kerentanan**.

Tidak ada dependency langsung yang terbukti tidak terpakai setelah memeriksa source, konfigurasi, dan script. Dependency langsung yang digunakan (Next.js, React, TypeScript, Tailwind CSS, ESLint, dan Lucide React) dipertahankan. `package.json` dan `package-lock.json` diselaraskan melalui npm.

## Vercel dan struktur project

Tidak ada script deployment Vercel atau paket Vercel pada konfigurasi/dependency project. Aturan ignore `/.vercel/` sengaja dipertahankan agar metadata lokal tidak masuk Git.

Sebelum: root berisi `.vercel/`, aset SVG starter di `public/`, satu komponen overlay yang tidak dipakai, konfigurasi dan source aplikasi, dokumentasi 01–17, serta cache lokal.

Sesudah: metadata Vercel, aset starter yang tidak terpakai, komponen mati, dan cache lokal dihapus. Source Next.js, konfigurasi wajib, `package-lock.json`, seluruh dokumentasi 01–17, dan folder runtime `.data/` dipertahankan; dokumentasi ini menambahkan bagian 18.

`AGENTS.md` dipertahankan sebagai aturan pengembangan. Saat `next dev` dijalankan pada Next.js 16.4.6, generator bawaan memperbarui heading aturan terkelola dari H1 menjadi H2; perubahan ini diverifikasi pada `node_modules/next/dist/server/lib/generate-agent-files.js` dan tidak dihapus. `CLAUDE.md` dipertahankan karena isinya meneruskan aturan ke `AGENTS.md`. Konfigurasi `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `tsconfig.json`, dan `next-env.d.ts` dipertahankan karena terkait toolchain Next.js/TypeScript.

## Environment dan localhost

Variabel yang dibaca kode:

| Variabel | Fungsi | Status |
|---|---|---|
| `N8N_WEBHOOK_URL` | URL webhook evaluasi | Dicantumkan di `.env.example`; wajib tersedia agar endpoint evaluasi dapat dijalankan |
| `SESSION_SECRET` | Secret sesi stabil, minimal 32 karakter | Opsional; jika kosong, secret lokal dibuat di `.data/` |
| `NODE_ENV` | Menentukan atribut cookie `Secure` | Diatur oleh runtime Next.js |

`.env.local` tidak dibaca, ditampilkan, diubah, atau dihapus. `.env.example` diperbarui tanpa nilai secret. Endpoint evaluasi tidak lagi memiliki fallback URL hardcoded; konfigurasi yang hilang menghasilkan `503`. Untuk aplikasi di Docker, hostname n8n harus dapat dijangkau dari container aplikasi dan tidak boleh mengasumsikan `localhost` adalah host.

`.gitignore` kini memuat cache/build, metadata `.vercel`, `.data`, environment selain `.env.example`, log, file sementara, PDF lokal, dan `*.tsbuildinfo`.

## Hasil pengujian

| Pemeriksaan | Hasil |
|---|---|
| `npm run lint` | Lulus |
| `npx tsc --noEmit` | Lulus |
| `npm run build` | Lulus pada Next.js 16.4.6 |
| `npm audit` | 0 kerentanan |
| Smoke test halaman production | `/login` dan `/forbidden`: 200; halaman terlindungi mengalihkan ke login (307); `/` mengalihkan ke login (307) |
| Smoke test API tanpa sesi | Endpoint evaluasi baru/lama: 401; `/api/auth/me`: 401; `/api/users`: 403; logout: 200; login kosong: 400; ganti password: 401; PATCH user: 403 |

Tidak ada script automated test dalam `package.json`. Port `localhost:5678` tidak dapat dijangkau saat pengujian, dan tidak ada workflow n8n di repository; karena itu eksekusi AI, autentikasi di sisi webhook, retry, duplikasi eksekusi, dan pencatatan status workflow tidak dapat diuji. Tidak ada database yang dapat diuji. Halaman diperiksa melalui HTTP lokal, bukan inspeksi console browser.

## Hal yang masih perlu ditangani

- Jalankan/import workflow evaluasi n8n secara terpisah dan verifikasi kontrak multipart/respons dengan data sintetis.
- Sepakati autentikasi outbound webhook bila endpoint tidak dibatasi pada jaringan lokal.
- Penyimpanan akun masih JSON satu-instance; hasil evaluasi tidak dipersistenkan.
- Belum ada audit log, retry idempoten, status eksekusi automasi tersimpan, atau test otomatis.
- Saat server dijalankan kembali, Next.js akan membuat ulang cache `.next/`; cache ini tetap di-ignore Git.
