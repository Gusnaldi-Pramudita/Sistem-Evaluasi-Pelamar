# 17. Kamus Penamaan

Dokumen ini mencatat perubahan yang benar-benar dilakukan dalam iterasi ini. Belum ada penggantian menyeluruh nama file, folder, komponen, field penyimpanan, role, atau workflow. Nama berbahasa Inggris yang dipertahankan adalah kontrak existing atau konvensi teknis dan harus dimigrasikan secara terencana.

| Nama Sebelumnya | Nama Baru | Lokasi File | Jenis Perubahan | Fungsi |
|---|---|---|---|---|
| `/api/evaluate` sebagai endpoint utama yang dipanggil antarmuka | `/api/evaluasi/proses` sebagai endpoint antarmuka; `/api/evaluate` tetap alias | `src/app/api/evaluate/route.ts`, `src/app/api/evaluasi/proses/route.ts`, `src/app/(workspace)/evaluasi/EvaluasiClient.tsx` | API internal, kompatibilitas dipertahankan | Mengirim CV untuk evaluasi n8n |
| `webhookUrl` | `urlWebhook` | `src/app/api/evaluate/route.ts` | Variabel internal | URL webhook evaluasi |
| `maxUploadBytes` | `batasUkuranUnggahByte` | `src/app/api/evaluate/route.ts` | Konstanta internal | Batas ukuran satu berkas |
| `maxRequestBytes` | `batasUkuranPermintaanByte` | `src/app/api/evaluate/route.ts` | Konstanta internal | Batas ukuran request |
| `request`, `token`, `user` | `permintaan`, `tokenSesi`, `pengguna` | `src/app/api/evaluate/route.ts` | Parameter/variabel internal | Request, token sesi, dan akun aktif |
| Pesan `Authentication required` | `Autentikasi diperlukan.` | `src/app/api/evaluate/route.ts` | Pesan kesalahan API | Menjelaskan sesi yang tidak sah |
| Pesan `Authentication required` | `Autentikasi diperlukan.` | `src/app/api/auth/me/route.ts` | Pesan kesalahan API | Menjelaskan sesi yang tidak sah |
| `webhookForm`, `position`, `file`, `response` (lokal handler) | `formulirWebhook`, `posisi`, `berkas`, `respons` | `src/app/api/evaluate/route.ts` | Variabel internal | Payload webhook dan respons upstream |

## Nama teknis/kontrak yang belum diubah

`POST`, `GET`, `PATCH`, `Request`, `Response`, `NextResponse`, nama file konvensi `page.tsx`/`route.ts`, `N8N_WEBHOOK_URL`, field multipart `posisi`/`cv_file`, cookie `seleva_session`, key JSON seperti `mustChangePassword`, izin seperti `evaluation:submit`, serta route lama tetap dipertahankan karena merupakan API/framework atau kontrak penyimpanan/integrasi. Role API dan field data existing juga belum diganti. Perubahan pada kontrak tersebut memerlukan migrasi kompatibel dan pembaruan klien, bukan penggantian teks global.

Workflow dan node n8n custom kini tersedia sebagai JSON berbahasa Indonesia; nama type node dan parameter teknis bawaan n8n tetap dipertahankan.

## Penamaan modul V2

Modul custom baru memakai nama Indonesia yang menerangkan fungsi dan konvensi yang sesuai:

| Nama | Lokasi | Makna |
|---|---|---|
| `analisisKualifikasi` | `src/kecerdasan-buatan/analisis-kualifikasi.ts` | Mengirim konteks pekerjaan dan teks CV ke layanan AI untuk menampilkan bukti |
| `riwayat-automasi` | `src/repositori/riwayat-automasi.ts`, `src/validasi/riwayat-automasi.ts` | Validasi, persistensi, idempotensi, dan statistik eksekusi n8n |
| `amankanNilaiCsv` | `src/utilitas/ekspor-csv.ts` | Mengamankan nilai ekspor dari formula spreadsheet |
| `Penerimaan Lamaran` | `automasi/n8n/workflow/penerimaan-lamaran.json` | Alur evaluasi berbantuan AI; status runtime nonaktif |
| `Penanganan Kesalahan Automasi` | `automasi/n8n/workflow/penanganan-kesalahan-automasi.json` | Catatan error workflow yang aman |
| `Pengiriman Notifikasi Keputusan HR (Test Sink)` | `automasi/n8n/workflow/pengiriman-notifikasi-keputusan-hr.json` | Verifikasi keputusan tersimpan; tidak mengirim pesan nyata |

Penamaan lama, field framework, kontrak API kompatibilitas, nama role/izin, dan jenis node bawaan n8n tidak diganti tanpa migrasi terencana.
