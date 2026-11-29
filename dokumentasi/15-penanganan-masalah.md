# 15. Penanganan Masalah

| Gejala | Kemungkinan penyebab | Tindakan |
|---|---|---|
| Tidak bisa login | Kredensial tidak sesuai atau akun nonaktif | Periksa username/password dan minta Super Admin memeriksa status akun |
| Diminta mengganti password | Akun baru atau belum menyelesaikan perubahan password | Selesaikan perubahan password sebelum membuka workspace |
| Akses ditolak | Izin yang diperlukan tidak diberikan | Minta Super Admin mengatur izin; jangan mengubah pemeriksaan API |
| Evaluasi gagal terhubung | `N8N_WEBHOOK_URL` salah atau n8n tidak aktif | Periksa URL dan konektivitas dari proses server |
| Evaluasi mengembalikan kesalahan webhook | Workflow gagal atau kontrak hasil berubah | Periksa eksekusi/log n8n dan cocokkan field `posisi`, `cv_file`, serta bentuk respons |
| File ditolak | Bukan PDF, kosong, atau melebihi 4 MB | Gunakan PDF yang valid dan tidak lebih dari batas |
| Sesi tidak bertahan setelah restart | Secret lokal hilang/berubah | Pertahankan `.data/session-secret` atau tetapkan `SESSION_SECRET` stabil |
| Perubahan akun tidak tersimpan | Izin tulis `.data/` tidak tersedia atau JSON rusak | Periksa izin filesystem dan log server; buat backup sebelum perbaikan data |

Jangan menghapus `.data/` sebagai langkah pemecahan masalah biasa; tindakan itu dapat menghilangkan seluruh akun dan mengganti secret lokal.
