# 07. Integrasi Kecerdasan Buatan

## Provider dan implementasi

Layanan ada di `src/kecerdasan-buatan/analisis-kualifikasi.ts`. Implementasi menggunakan `fetch` bawaan Node.js, bukan SDK AI. Provider harus kompatibel dengan format OpenAI Chat Completions; identitas provider/model runtime belum ditetapkan. Konfigurasi server-only:

- `AI_PROVIDER_URL`: URL HTTPS lengkap endpoint Chat Completions.
- `AI_PROVIDER_API_KEY`: API key provider, hanya dibaca di server.
- `AI_MODEL`: identifier model provider.

Backend internal `POST /api/automasi/evaluasi-ai` memvalidasi payload lalu memanggil URL provider secara langsung. Request menggunakan Bearer token, `temperature: 0`, `response_format: { "type": "json_object" }`, dan timeout 60 detik. Tidak ada retry otomatis untuk panggilan AI. Error dikelompokkan sebagai konfigurasi, timeout, provider, atau respons; isi CV maupun token tidak dicetak pada log.

## Instruksi, output, dan validasi

System prompt secara eksplisit memperlakukan CV sebagai data tidak tepercaya, menolak instruksi yang tertanam di dalamnya, meminta fakta eksplisit saja, dan melarang penggunaan atribut sensitif. AI hanya menyajikan keterampilan/pengalaman yang ditemukan, bukti terhadap kebutuhan posisi, hal yang belum tersedia, ringkasan yang dapat diperiksa, dan pertanyaan wawancara netral.

Output JSON divalidasi pada `src/validasi/hasil-evaluasi.ts` dan workflow. Field wajib: `ringkasan_ai`, `kelebihan`, `kekurangan`, `evaluasi_lengkap`, `informasi_belum_tersedia`, dan `pertanyaan_wawancara`. Batas ukuran dan jumlah item diterapkan. Skor, ranking, rekomendasi penerimaan/penolakan, dan keputusan otomatis tidak diterima.

## Status runtime dan batas pengujian

Workflow memanggil service AI melalui hostname Compose internal `aplikasi:3000`. Saat audit, ketiga nilai konfigurasi provider tidak tersedia pada container aplikasi. Oleh sebab itu koneksi provider, model aktual, perilaku respons eksternal, timeout provider, dan alur AI end-to-end belum dapat diuji. Jangan mengaktifkan workflow produksi sebelum owner n8n, credential webhook, konfigurasi provider, dan uji CV sintetis diverifikasi.
