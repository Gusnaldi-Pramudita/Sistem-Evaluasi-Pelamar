# 09. Penjelasan Source Code

Dokumentasi ini mengikuti struktur aktual pada branch V2. Nama berkas/fungsi framework seperti `page.tsx`, `route.ts`, `POST`, `GET`, dan `PATCH` dipertahankan karena merupakan konvensi Next.js.

## Peta file utama aktual

| Nama/lokasi file | Fungsi dan masukan | Keluaran/business logic | Hubungan |
|---|---|---|---|
| `src/app/api/lamaran/route.ts` | Handler GET/POST untuk daftar dan pembuatan lamaran; menerima filter/payload dan `Idempotency-Key` | JSON paginasi atau lamaran tersimpan; menolak duplikasi/izin tidak sah | Validasi lamaran → repository → PostgreSQL |
| `src/app/api/lamaran/[id]/dokumen/route.ts` | Handler POST multipart `cv_file` dan UUID lamaran | Metadata dokumen dan status; PDF disimpan privat setelah validasi ukuran/format/hash | Otorisasi → validator dokumen → repository/volume |
| `src/app/api/evaluasi/proses/route.ts` | Handler POST untuk `idLamaran` dan kunci idempotensi | Status peluncuran; mencatat status gagal secara eksplisit bila webhook tidak tersedia | Layanan peluncuran → riwayat PostgreSQL → webhook n8n |
| `src/app/api/statistik-dashboard/route.ts` | Handler GET dengan otorisasi `dashboard:view` | Mengembalikan jumlah pelamar, posisi aktif, lamaran, evaluasi, dan kesiapan integrasi tanpa secret | PostgreSQL (`$transaction`) → `DashboardClient` |
| `src/app/(workspace)/evaluasi/EvaluasiClient.tsx` | Form upload PDF (maks 4 MB), tambah posisi pekerjaan, dan data pelamar opsional | Mengirim pelamar, lamaran, dokumen, dan memicu `/api/evaluasi/proses` lalu memantau status | `/api/posisi-pekerjaan`, `/api/pelamar`, `/api/lamaran`, `/api/evaluasi/proses` |
| `src/app/(workspace)/pengaturan/PengaturanClient.tsx` | Form posisi pekerjaan dan ringkasan kesiapan layanan | Menampilkan posisi aktif dari PostgreSQL serta status integrasi database/n8n/AI | `/api/posisi-pekerjaan`, `/api/kesehatan` |
| `src/app/api/automasi/evaluasi-ai/route.ts` | Endpoint POST internal dengan `X-Webhook-Token`; payload CV/posisi | Hasil AI JSON tervalidasi atau error terkontrol | Validator payload → `analisisKualifikasi` → validator hasil |
| `src/kecerdasan-buatan/analisis-kualifikasi.ts` | `analisisKualifikasi(masukan)` memerlukan teks CV dan konteks posisi | Structured JSON, nama host provider, model; timeout 60 detik | `fetch` HTTPS server-side; tidak memakai SDK |
| `src/repositori/riwayat-automasi.ts` | Mulai/ubah/ambil riwayat, ID eksekusi, correlation dan idempotensi | Status automasi, statistik, durasi, retry maksimum tiga | Prisma/PostgreSQL dan `LogAktivitas` |
| `src/utilitas/ekspor-csv.ts` | `amankanNilaiCsv(nilai: string \| number)` | Field CSV ter-quote; nilai formula spreadsheet diawali apostrof | Dipakai `RingkasanClient`; diuji tanpa akses database |
| `src/app/(workspace)/ringkasan/RingkasanClient.tsx` | Props izin ekspor/tinjau dan data dari `AppProvider` | Tabel, pencarian, export CSV, dialog tinjauan HR | API tinjauan HR dan utilitas CSV |
| `prisma/schema.prisma` | Model akun, pelamar, posisi, lamaran, dokumen, hasil, tinjauan, riwayat, dan audit | Relasi, enum, indeks; nama SQL Indonesia melalui `@@map`/`@map` | Migrasi PostgreSQL pada `prisma/migrations/` |
| `automasi/n8n/workflow/*.json` | Workflow n8n yang diekspor tanpa nilai credential | Webhook, ekstraksi, panggilan service AI, sink notifikasi | Berkomunikasi dengan hostname `aplikasi:3000`; ketiganya tetap nonaktif |

Parameter rinci dan kontrak API dijelaskan dalam [dokumentasi API](./06-dokumentasi-api.md), schema database dalam [dokumentasi basis data](./05-basis-data.md), dan diagram sistem dalam [arsitektur aktual](./02-arsitektur-sistem.md).

Bagian di bawah menyimpan catatan implementasi legacy awal; setiap uraian yang menyebut data hanya in-memory atau belum ada database sudah superseded oleh peta file dan status runtime aktual di atas.

## Modul utama

| Nama file | Lokasi file | Nama class atau function | Fungsi kode | Parameter masukan | Nilai keluaran | Alur kerja | Dependensi | Hubungan dengan modul lain | Penjelasan teknis |
|---|---|---|---|---|---|---|---|---|---|
| `route.ts` | `src/app/api/evaluate/route.ts` | `POST` | Memeriksa dan meneruskan CV ke n8n | `Request` multipart | `NextResponse` JSON/status | Cookie → user/izin → validasi batas/file → fetch webhook → validasi hasil terstruktur | `next/headers`, `next/server`, `lib/auth`, `validasi/hasil-evaluasi` | Dipakai alias Indonesia dan antarmuka evaluasi | Mengirim token webhook, membatasi PDF 4 MB dan timeout 30 detik; mengabaikan skor/rekomendasi |
| `route.ts` | `src/app/api/evaluasi/proses/route.ts` | `POST` (re-export) | Menyediakan URL evaluasi Indonesia | Sama dengan endpoint lama | Sama dengan endpoint lama | Meneruskan handler yang sama | Route evaluasi lama | Dipanggil antarmuka; URL lama tetap kompatibel | Alias tanpa duplikasi implementasi |
| `auth.ts` | `src/lib/auth.ts` | `createSessionToken`, `getSessionUser`, `requirePermission` | Membuat dan memeriksa sesi | User/ token/ izin | Token, user, atau redirect | HMAC → validasi klaim → cek akun dan versi sesi | `node:crypto`, `next/headers`, `next/navigation`, `user-store.ts` | Dipakai layout dan API terproteksi | Cookie HttpOnly ditetapkan pada route login/perubahan password |
| `user-store.ts` | `src/lib/user-store.ts` | `authenticateUser`, `createManagedUser`, `updateManagedUser`, `changeUserPassword` | Mengelola akun lokal | Kredensial atau perubahan user | Data akun atau `null` | Antrean operasi → baca JSON → validasi/perbarui → tulis atomik | `node:crypto`, `node:fs/promises`, `permissions.ts` | Digunakan API auth dan users | Password disimpan sebagai scrypt hash; secret sesi dibuat lokal bila tidak dikonfigurasi |
| `permissions.ts` | `src/lib/permissions.ts` | `isUserRole`, `isValidPermissionSet`, `getDefaultRoute` | Mendefinisikan role dan aturan izin | Nilai tidak tepercaya/daftar izin | Boolean atau rute | Validasi role/izin dan aturan dependensi izin | Tidak ada modul internal | Dipakai API, autentikasi, dan UI manajemen user | Izin tetap diperiksa di server |
| `EvaluasiClient.tsx` | `src/app/(workspace)/evaluasi/EvaluasiClient.tsx` | `validasiHasilEvaluasi`, `handleBatchSubmit` | Mengirim PDF dan merender bukti hasil evaluasi | Berkas, posisi, respons JSON | State progres dan hasil | Validasi lokal → fetch endpoint Indonesia → validasi respons → update state | React, Lucide, `AppProvider`, `ApplicantAvatar` | Memanggil `/api/evaluasi/proses` | Tidak menampilkan skor atau mengambil keputusan rekrutmen |
| `AppProvider.tsx` | `src/components/AppProvider.tsx` | `AppProvider`, `useAppData` | Menyediakan state sementara hasil evaluasi | Children dan data evaluasi | Context React | Memulai kosong → tambah hasil ke state | React | Dipakai layout dan halaman workspace | State belum disimpan ke server/database |

## Potongan kode aktual

Pemeriksaan izin dan autentikasi pada endpoint evaluasi:

```ts
const tokenSesi = (await cookies()).get("seleva_session")?.value;
const pengguna = await getSessionUser(tokenSesi);
if (!pengguna) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
if (!pengguna.permissions.includes("evaluation:submit")) {
  return NextResponse.json({ error: "Akun tidak memiliki izin mengirim evaluasi." }, { status: 403 });
}
```

Pemeriksaan ini dijalankan di server; menyembunyikan tombol pada UI bukan pengganti otorisasi.

Validasi berkas sebelum diteruskan ke n8n:

```ts
const berkas = formulir.get("cv_file");
const posisi = formulir.get("posisi");
if (!(berkas instanceof File) || typeof posisi !== "string" || !posisi.trim()) {
  return NextResponse.json({ error: "Sertakan posisi dan satu file CV PDF." }, { status: 400 });
}
if (!berkas.name.toLowerCase().endsWith(".pdf") || (berkas.type && berkas.type !== "application/pdf")) {
  return NextResponse.json({ error: "File yang diunggah harus berformat PDF." }, { status: 400 });
}
```

Server kemudian membuat `FormData`, mengirim `POST` ke webhook, mem-parsing JSON bila memungkinkan, dan meneruskan status kesalahan upstream. Ini mencegah file/jenis permintaan yang tidak sesuai masuk ke automasi, tetapi bukan pengganti pemindaian malware atau validasi isi PDF.

## Alur autentikasi

`POST /api/auth/login` memvalidasi JSON, memanggil `authenticateUser`, membuat token HMAC melalui `createSessionToken`, lalu menyetel cookie HttpOnly. Route terproteksi membaca cookie dan memeriksa akun aktif, masa berlaku, serta versi sesi. Penonaktifan akun atau perubahan password menaikkan versi sesi sehingga token lama tidak berlaku lagi.
