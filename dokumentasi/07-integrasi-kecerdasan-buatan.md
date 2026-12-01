# 07. Integrasi Kecerdasan Buatan

## Provider dan implementasi

Layanan AI berada pada [analisis-kualifikasi.ts](file:///d:/Sistem%20Evaluasi%20Pelamar%20Berbasis%20AI/src/kecerdasan-buatan/analisis-kualifikasi.ts) dan diekspos secara internal melalui [route.ts](file:///d:/Sistem%20Evaluasi%20Pelamar%20Berbasis%20AI/src/app/api/automasi/evaluasi-ai/route.ts) (`POST /api/automasi/evaluasi-ai` dengan autentikasi `X-Webhook-Token`). Implementasi menggunakan `fetch` bawaan Node.js terhadap endpoint kompatibel **OpenAI Chat Completions** dari **Google Gemini API**:

- `AI_PROVIDER_URL`: `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` (wajib HTTPS; fungsi `normalisasiEndpointChatCompletions` mencegah duplikasi path `/chat/completions`).
- `AI_PROVIDER_API_KEY`: API key Gemini yang dibaca hanya di sisi server melalui `Authorization: Bearer <token>`.
- `AI_MODEL`: `gemini-3.5-flash-lite` (atau model Gemini Flash/Flash-Lite stabil yang tersedia).

Permintaan mengirim `temperature: 0`, `response_format: { "type": "json_object" }`, batas waktu 30 detik per percobaan, serta **retry terbatas** maksimal 2 kali hanya untuk gangguan transien (`429`, `502`, `503`, atau timeout jaringan) dengan membaca header `Retry-After` (maksimum 2,5 detik). Kesalahan `401`/`403` langsung dilaporkan sebagai `KONFIGURASI` tanpa retry. Isi CV dan API key tidak pernah dicatat dalam log atau dikirim ke frontend.

## Instruksi, output, dan validasi

System prompt secara eksplisit memperlakukan field `isiCv` sebagai data dokumen tidak tepercaya (*untrusted input*) untuk mencegah *prompt injection*, melarang komentar terhadap nama field internal JSON, membatasi ekstraksi hanya pada fakta tertulis di dalam CV, melarang penggunaan atribut pribadi sensitif (usia, gender, agama, etnis, kesehatan, disabilitas, orientasi seksual, pandangan politik), serta melarang pemberian skor, peringkat, atau keputusan penerimaan/penolakan.

Output JSON dibersihkan dari pagar markdown jika ada oleh `bacaKontenJawaban`, lalu divalidasi ketat oleh `validasiHasilEvaluasi` pada [hasil-evaluasi.ts](file:///d:/Sistem%20Evaluasi%20Pelamar%20Berbasis%20AI/src/validasi/hasil-evaluasi.ts) dan node `Validasi Respons AI` di n8n. Field wajib:

- `ringkasan_ai`
- `kelebihan` (daftar bukti kualifikasi eksplisit)
- `kekurangan` (daftar aspek kualifikasi posisi yang belum ditemukan atau perlu diverifikasi)
- `evaluasi_lengkap`
- `informasi_belum_tersedia`
- `pertanyaan_wawancara`

Keputusan akhir tetap menjadi wewenang HR melalui endpoint `POST /api/tinjauan-hr`.
