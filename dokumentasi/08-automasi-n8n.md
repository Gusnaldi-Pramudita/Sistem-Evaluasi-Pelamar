# 08. Automasi n8n

## Status runtime

n8n 2.49.8 berjalan di `http://localhost:5678`, menggunakan PostgreSQL database `automasi_n8n`, volume persisten, key enkripsi dari environment, health check, timezone `Asia/Jakarta`, dan port host loopback. Health endpoint `/healthz` merespons `200`. Database n8n memiliki schema internal yang terpisah dari aplikasi.

Dua workflow repository telah diimpor dan diverifikasi dengan CLI:

| Workflow | Peran | Status |
|---|---|---|
| `Penerimaan Lamaran` | Webhook validasi, pengambilan lamaran/CV, ekstraksi PDF, layanan AI, validasi output, penyimpanan hasil, dan pelaporan gagal | Nonaktif |
| `Penanganan Kesalahan Automasi` | Error Trigger dengan ringkasan metadata eksekusi tanpa payload CV | Nonaktif |
| `Pengiriman Notifikasi Keputusan HR (Test Sink)` | Memeriksa keputusan HR yang sudah tersimpan dan mencatat ke test sink lokal; tidak mengirim pesan | Nonaktif |

Ketiga workflow diimpor ke database n8n dan status `active=false` diverifikasi langsung. Halaman n8n masih berada pada `/setup`, jadi owner belum dibuat. Node credential JSON hanya placeholder dan belum menunjuk ke credential aktif. Uji integrasi membuktikan aplikasi mencatat peluncuran gagal ketika webhook tidak aktif; uji tersebut bukan eksekusi workflow AI.

## Menyiapkan owner dan credential

1. Buka `http://localhost:5678` dan selesaikan pembuatan owner secara manual. Runtime masih menampilkan formulir `Set up owner account`; jangan mengirim password owner ke repository atau chat.
2. Buat credential **Header Auth** pada n8n:
   - Nama: `Token Internal Aplikasi`
   - Nama header: `X-Webhook-Token`
   - Nilai: nilai `N8N_WEBHOOK_TOKEN` yang sama dengan `.env` Compose.
3. Pasang credential pada node berikut; jangan menaruh token di JSON workflow atau ekspor:
   - `Penerimaan Lamaran`: `Terima Permintaan Evaluasi`, `Ambil Data Lamaran`, `Unduh Dokumen CV`, `Jalankan Analisis Kualifikasi AI`, `Simpan Hasil Evaluasi`, `Catat Kegagalan Automasi`.
   - `Penanganan Kesalahan Automasi`: `Catat Kegagalan Workflow`.
   - `Pengiriman Notifikasi Keputusan HR (Test Sink)`: `Terima Permintaan Notifikasi HR`, `Verifikasi Keputusan Tersimpan`.
4. Konfigurasikan `AI_PROVIDER_URL` (HTTPS, kompatibel OpenAI Chat Completions), `AI_PROVIDER_API_KEY`, dan `AI_MODEL` pada `.env`, lalu bangun ulang aplikasi agar environment termuat.
5. Uji dengan data sintetis: autentikasi, PDF, output JSON, penyimpanan, idempotensi/duplikasi, timeout, dan status gagal. Ketiga workflow harus tetap nonaktif sampai semua kriteria uji lulus; test sink tidak boleh diganti dengan pengiriman nyata tanpa persetujuan.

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

## Privasi, keputusan manusia, dan batas pengujian

CV hanya diunduh oleh workflow menggunakan token internal; akses dokumen memeriksa hash dan metadata. Prompt mengarahkan provider memperlakukan CV sebagai data tidak tepercaya dan mengabaikan instruksi di dalamnya. Atribut sensitif pribadi bukan kriteria dan tidak boleh digunakan sebagai dasar evaluasi.

AI tidak memberi skor/ranking, rekomendasi penerimaan/penolakan, atau keputusan otomatis. HR berwenang meninjau bukti dan menyimpan keputusan secara eksplisit di aplikasi.

Owner n8n, credential Header Auth aktif, dan konfigurasi provider/model AI belum tersedia. Maka import runtime dan status nonaktif telah diverifikasi, tetapi webhook terautentikasi, aktivasi, eksekusi workflow, AI, penyimpanan hasil via n8n, notifikasi, serta recovery saat pekerjaan berjalan belum diuji.
