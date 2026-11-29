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
