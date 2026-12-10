# 15. Penanganan Masalah (Seleva V2)

| Gejala | Kemungkinan penyebab | Tindakan |
|---|---|---|
| Tidak bisa login | Kredensial tidak sesuai, akun nonaktif, atau PostgreSQL belum sehat | Periksa status service `basis-data` dan kredensial akun pada tabel `pengguna` |
| Diminta mengganti password | Akun baru atau flag `harusGantiSandi` aktif | Selesaikan penggantian password di `/ganti-password` sebelum membuka workspace |
| Akses ditolak (`403`) | Izin peran tidak mencukupi | Minta Super Admin memeriksa peran dan izin pada menu `/users` |
| Evaluasi gagal terhubung ke n8n | `N8N_WEBHOOK_URL` salah, workflow nonaktif, atau header `X-Webhook-Token` tidak cocok | Pastikan container `automasi` sehat, workflow `Penerimaan Lamaran` aktif, dan token Header Auth sesuai `.env` |
| Evaluasi mengembalikan error AI (`429`/`502`/`503`) | Kuota Google Gemini API terlampaui atau `AI_PROVIDER_API_KEY` belum siap | Periksa `AI_PROVIDER_URL`, `AI_MODEL`, dan kuota Gemini API; gunakan tombol **Coba ulang** pada Dashboard jika status `GAGAL` |
| Upload PDF ditolak | Berkas bukan PDF valid (`%PDF-`), kosong, atau melebihi 4 MB | Gunakan berkas CV PDF valid berukuran maksimal 4 MB |
| Sesi hilang setelah restart | `SESSION_SECRET` belum ditetapkan stabil pada `.env` | Pastikan `SESSION_SECRET` minimal 32 karakter terkonfigurasi tetap pada `.env` |
| Port PostgreSQL/aplikasi tidak terbuka | Docker Engine belum berjalan atau konflik port host | Jalankan Docker Desktop dan verifikasi `docker compose ps -a` pada `127.0.0.1` |

Jangan menghapus `.data/`, `.env`, `.env.local`, atau named volume Docker (`volume-basis-data`, `volume-automasi`, `volume-dokumen-pelamar`) saat melakukan pemecahan masalah.
