# 08. Automasi n8n

## Status runtime

n8n 2.49.8 berjalan di `http://localhost:5678`, menggunakan PostgreSQL database `automasi_n8n`, volume persisten, key enkripsi dari environment, health check, timezone `Asia/Jakarta`, dan port host loopback. Health endpoint `/healthz` merespons `200`. Database n8n memiliki schema internal yang terpisah dari aplikasi.

Tiga workflow repository telah diimpor dan diverifikasi dengan CLI:

| Workflow | Peran | Status |
|---|---|---|
| `Penerimaan Lamaran` | Webhook validasi, pengambilan lamaran/CV, ekstraksi PDF, layanan AI, validasi output, penyimpanan hasil, dan pelaporan gagal | Aktif (`active=true`) |
| `Penanganan Kesalahan Automasi` | Error Trigger dengan ringkasan metadata eksekusi tanpa payload CV | Aktif (`active=true`) |
| `Pengiriman Notifikasi Keputusan HR (Test Sink)` | Memeriksa keputusan HR yang sudah tersimpan dan mencatat ke test sink lokal; tidak mengirim pesan | Nonaktif (`active=false`) |

Ketiga workflow ada di database n8n (`automasi_n8n`). Owner n8n telah dibuat dan credential Header Auth `Token Internal Aplikasi` (`X-Webhook-Token`) telah dikonfigurasi menggunakan mekanisme resmi n8n tanpa menyimpan token pada JSON workflow. Node Webhook pada `penerimaan-lamaran.json` dan `pengiriman-notifikasi-keputusan-hr.json` dilengkapi `webhookId` agar n8n mendaftarkan path produksi `/webhook/evaluasi-cv` secara persisten, dan node `Susun Status Kegagalan` dilengkapi fallback aman saat membaca konteks error branch. Workflow `Penerimaan Lamaran` dan `Penanganan Kesalahan Automasi` berstatus aktif (`active=true`), sedangkan `Pengiriman Notifikasi Keputusan HR (Test Sink)` tetap nonaktif.

## Menyiapkan owner dan credential

1. Buka `http://localhost:5678` dan buat owner secara manual (telah diselesaikan pada runtime lokal).
2. Buat atau impor credential **Header Auth** pada n8n:
   - Nama: `Token Internal Aplikasi`
   - Nama header: `X-Webhook-Token`
   - Nilai: nilai `N8N_WEBHOOK_TOKEN` yang sama dengan `.env` Compose.
3. Hubungkan credential (ID `45f83d6e-b4c7-4e6f-a887-b34e98ca6595`) pada node berikut tanpa menaruh token di JSON workflow atau ekspor:
   - `Penerimaan Lamaran`: `Terima Permintaan Evaluasi`, `Ambil Data Lamaran`, `Unduh Dokumen CV`, `Jalankan Analisis Kualifikasi AI`, `Simpan Hasil Evaluasi`, `Catat Kegagalan Automasi`.
   - `Penanganan Kesalahan Automasi`: `Catat Kegagalan Workflow`.
   - `Pengiriman Notifikasi Keputusan HR (Test Sink)`: `Terima Permintaan Notifikasi HR`, `Verifikasi Keputusan Tersimpan`.
4. Konfigurasikan `AI_PROVIDER_URL` (`https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`), `AI_PROVIDER_API_KEY`, dan `AI_MODEL` (`gemini-3.5-flash-lite`) pada `.env`, lalu bangun ulang aplikasi agar environment termuat.
5. Uji dengan data sintetis dan aktifkan workflow `Penerimaan Lamaran` serta `Penanganan Kesalahan Automasi`. Workflow notifikasi test sink tetap nonaktif kecuali digunakan untuk uji sink lokal.

## Rangkaian workflow penerimaan

Workflow menggunakan hostname internal Compose `aplikasi:3000`, bukan `localhost`:

1. `Terima Permintaan Evaluasi` menerima `POST /webhook/evaluasi-cv` dengan Header Auth.
2. `Validasi Permintaan` memeriksa UUID, ID korelasi, dan kunci idempotensi.
3. Node HTTP terautentikasi mengambil konteks posisi/lamaran dan dokumen CV privat.
4. `Ekstraksi Teks CV` mengekstrak binary PDF dengan batas halaman; `Susun Permintaan Analisis` memeriksa teks dan menggabungkannya dengan kriteria pekerjaan.
5. Endpoint layanan AI terpusat memvalidasi payload, menerapkan instruksi keselamatan, meminta JSON terstruktur, memeriksa batas output, dan mengembalikan hanya bukti, ringkasan, informasi yang belum tersedia, serta pertanyaan wawancara.
6. Node validasi memeriksa skema respons sebelum memanggil `/api/evaluasi/hasil`.
7. Cabang kesalahan mencatat kode error terkontrol ke `/api/automasi/riwayat`. Status/correlation/idempotency disimpan aplikasi di PostgreSQL.

```mermaid
flowchart LR
  webhook[Terima Permintaan Evaluasi] --> validasi[Validasi Permintaan]
  validasi --> lamaran[Ambil Data Lamaran]
  lamaran --> dokumen[Unduh Dokumen CV]
  dokumen --> ekstrak[Ekstraksi Teks CV]
  ekstrak --> susun[Susun Permintaan Analisis]
  susun --> ai[Jalankan Analisis Kualifikasi AI]
  ai --> validasiAi[Validasi Respons AI]
  validasiAi --> simpan[Simpan Hasil Evaluasi]
  validasi -->|error output| gagal[Susun Status Kegagalan]
  lamaran -->|error output| gagal
  dokumen -->|error output| gagal
  ekstrak -->|error output| gagal
  susun -->|error output| gagal
  ai -->|error output| gagal
  validasiAi -->|error output| gagal
  simpan -->|error output| gagal
  gagal --> catat[Catat Kegagalan Automasi]
```

Workflow notifikasi test sink menerima keputusan `DITERIMA`/`DITOLAK`, memverifikasi keputusan itu sudah tersimpan melalui API internal, lalu mengembalikan status `TEST_SINK_TIDAK_MENGIRIM`. Node pengiriman email/pesan nyata tidak ada.

Webhook menjawab segera (`onReceived`); status aktual dilacak melalui riwayat database dan dashboard. HTTP request memiliki timeout. Retry dimulai oleh endpoint aplikasi dengan kunci idempotensi yang sama; duplicate prevention dan transisi status diterapkan repository.

Execution data sukses dan error diatur `none` agar CV tidak tersimpan sebagai payload riwayat n8n. Jangan mengaktifkan penyimpanan progress. Retensi execution metadata dibatasi 14 hari; log aplikasi menyimpan kode kesalahan terkendali, bukan teks CV.

## Privasi, keputusan manusia, dan status pengujian

CV hanya diunduh oleh workflow menggunakan token internal; akses dokumen memeriksa hash dan metadata. Prompt mengarahkan provider memperlakukan field `isiCv` sebagai data tidak tepercaya dan mengabaikan instruksi di dalamnya. Atribut sensitif pribadi bukan kriteria dan tidak boleh digunakan sebagai dasar evaluasi.

AI tidak memberi skor/ranking, rekomendasi penerimaan/penolakan, atau keputusan otomatis. HR berwenang meninjau bukti dan menyimpan keputusan secara eksplisit di aplikasi.

Autentikasi webhook `X-Webhook-Token` (penolakan `403` tanpa token), ekstraksi PDF, pemanggilan Google Gemini API, penyimpanan JSON terstruktur ke `hasil_evaluasi`, pencatatan `idEksekusiN8n`, dan penanganan error branch telah diverifikasi pada runtime lokal. Workflow `Pengiriman Notifikasi Keputusan HR (Test Sink)` sengaja dibiarkan nonaktif agar tidak dianggap pengiriman pesan nyata.
