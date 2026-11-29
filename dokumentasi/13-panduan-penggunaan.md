# 13. Panduan Penggunaan

## Login dan akun

Masuk menggunakan akun yang telah dibuat. Pada login pertama atau setelah admin membuat akun, ganti password awal. Super Admin dapat mengelola akun, role, status aktif, dan izin. Role yang tersedia: Super Admin, HR Evaluator, dan Viewer.

## Evaluasi CV

1. Buka halaman **Evaluasi CV** dengan akun yang memiliki izin mengirim evaluasi.
2. Pilih posisi dan file PDF.
3. Pastikan tiap file tidak kosong dan ukurannya tidak lebih dari 4 MB.
4. Kirim evaluasi ke webhook n8n yang telah dikonfigurasi.
5. Tinjau bukti yang ditemukan, aspek yang perlu diverifikasi, informasi yang belum tersedia, dan pertanyaan wawancara bersama HR.

Jangan gunakan hasil AI sebagai peringkat atau rekomendasi seleksi. Keputusan akhir wajib dibuat oleh HR. Hasil hanya berada di state browser saat ini dan dapat hilang ketika halaman/sesi dimulai ulang; persistensi PostgreSQL belum terhubung.

## Halaman lain

Dashboard, ringkasan, pengaturan, dan bantuan tersedia sesuai izin masing-masing. Dashboard tidak memuat data contoh; hasil sementara diberi keterangan bahwa data belum tersimpan ke PostgreSQL.
