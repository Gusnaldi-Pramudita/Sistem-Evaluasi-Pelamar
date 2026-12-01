# 16. Riwayat Perubahan

## 2026-11-29 — Catatan iterasi awal (historis)

- Menambahkan dokumentasi teknis terstruktur dalam Bahasa Indonesia.
- Menambahkan endpoint evaluasi `/api/evaluasi/proses` sebagai alias untuk mempertahankan kompatibilitas `/api/evaluate`.
- Mengarahkan antarmuka evaluasi ke endpoint Indonesia.
- Mengubah nama internal dan pesan terkait pada handler evaluasi ke Bahasa Indonesia.
- Tidak ada perubahan skema database atau workflow n8n karena keduanya tidak tersedia di repository.

Catatan ini merangkum perubahan pada iterasi dokumentasi dan alias API; lihat perubahan Git untuk rincian lengkap.

## 2026-11-29 — Finalisasi integrasi dan verifikasi

- Menambahkan kolom ID eksekusi n8n, pencatatan error workflow, statistik retry, dan batas tiga percobaan.
- Mengimpor tiga workflow n8n tetap nonaktif; notifikasi menggunakan test sink tanpa pengiriman nyata.
- Menguji backup privat dan restore scratch, termasuk database aplikasi/n8n dan volume; tidak menyentuh volume utama.
- Menambahkan perlindungan formula injection pada ekspor CSV serta dua tes regresi.
- Memperbarui panduan AI, n8n, keamanan, API, backup, arsitektur, roadmap, dan audit berdasarkan hasil runtime.
- Tidak ada commit/push; konfigurasi owner n8n, credential webhook, dan AI provider masih manual.

## 2026-12-01 — Penyelesaian Docker PATH, DBeaver, n8n Aktif, Google Gemini AI, dan UI E2E

- Menambahkan lokasi aktual Docker CLI (`%LOCALAPPDATA%\Programs\DockerDesktop\resources\bin`) ke User `PATH` Windows tanpa menimpa PATH existing.
- Memverifikasi koneksi PostgreSQL melalui DBeaver pada `127.0.0.1:5432` (12 tabel aplikasi terbaca, isolasi antar-database terjaga).
- Mengimpor credential Header Auth `Token Internal Aplikasi` (`X-Webhook-Token`) ke n8n dari `.env`, menambahkan `webhookId` pada node Webhook agar path produksi `/webhook/evaluasi-cv` terdaftar persisten, memperbaiki fallback konteks error pada node `Susun Status Kegagalan`, serta mengaktifkan `Penerimaan Lamaran` dan `Penanganan Kesalahan Automasi`.
- Mengintegrasikan dan mengaudit Google Gemini API (`https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`, model `gemini-3.5-flash-lite`) dengan normalisasi endpoint, pembersihan JSON pagar markdown, batas waktu 30 detik/percobaan, penanganan `429` (`BATAS_LAJU`), dan retry terbatas maksimal 2 kali.
- Menyempurnakan UI `/dashboard` (`/api/statistik-dashboard`), `/evaluasi` (form tambah posisi pekerjaan, tampilan persyaratan posisi, data pelamar opsional), `/ringkasan` (label status Bahasa Indonesia), `/pengaturan`, dan `/bantuan`, serta menghapus baris duplikat pada `UsersClient.tsx`.
- Menutup kerentanan kritis `cross-spawn` (`GHSA-ghv9-86vm-4v8m`) melalui override terarah `^7.1.2` sehingga `npm audit --audit-level=high` melaporkan 0 kerentanan.
- Memverifikasi alur E2E penuh (upload PDF sintetis → n8n → Google Gemini → PostgreSQL → Dashboard → Tinjauan HR), pengujian browser headless Chrome (`0` console error, `0` overflow), 31/31 tes unit, production build Node.js 24.11.1, serta backup & restore scratch.
