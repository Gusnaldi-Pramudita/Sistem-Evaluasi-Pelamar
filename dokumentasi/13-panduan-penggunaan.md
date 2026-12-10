# 13. Panduan Penggunaan (Seleva V2)

## 1. Login dan Manajemen Akun

- Buka `http://localhost:3000` lalu masuk menggunakan akun yang terdaftar di PostgreSQL (pada login pertama akun baru, selesaikan penggantian kata sandi di `/ganti-password`).
- Role yang tersedia: **Super Admin**, **HR Evaluator**, dan **Viewer**. Pengaturan peran dan izin akses dapat dikelola oleh Super Admin pada menu **Manajemen User** (`/users`).

## 2. Mengelola Posisi Pekerjaan

- Posisi pekerjaan beserta persyaratannya dapat dibuat langsung melalui tombol **Tambah posisi pekerjaan** di halaman **Evaluasi CV** (`/evaluasi`) atau melalui halaman **Pengaturan** (`/pengaturan`).
- Setiap posisi yang disimpan langsung tersimpan ke tabel `posisi_pekerjaan` di PostgreSQL dan muncul pada daftar pilihan evaluasi.

## 3. Mengunggah dan Mengevaluasi CV

1. Buka menu **Evaluasi CV** (`/evaluasi`).
2. Pilih posisi pekerjaan yang dituju (persyaratan posisi akan tampil di bawah pilihan).
3. Pilih satu atau beberapa berkas CV berformat **PDF** (maksimal **4 MB** per berkas), dan isi data pelamar opsional (nama, email, nomor telepon).
4. Klik **Kirim CV**. Backend menyimpan pelamar, lamaran, dan dokumen ke volume privat, lalu memicu workflow `Penerimaan Lamaran` di n8n untuk mengekstrak teks PDF dan memanggil **Google Gemini (`gemini-3.5-flash-lite`)**.
5. Hasil ekstraksi faktual tersimpan secara permanen di PostgreSQL (`hasil_evaluasi`).

## 4. Meninjau Bukti & Menyimpan Keputusan HR

- Buka menu **Ringkasan Hasil** (`/ringkasan`) untuk mencari, memfilter posisi, atau mengekspor daftar lamaran ke CSV (terproteksi dari formula injection).
- Klik **Lihat bukti dan tinjau** untuk melihat ringkasan, bukti yang ditemukan, aspek yang perlu diverifikasi, informasi yang belum tersedia, dan pertanyaan wawancara.
- **Keputusan akhir wajib dibuat oleh HR:** pilih `Perlu ditinjau ulang`, `Diterima oleh HR`, atau `Ditolak oleh HR`, tambahkan catatan bila diperlukan, lalu klik **Simpan tinjauan HR**.

## 5. Dashboard & Pemantauan Automasi

- Halaman **Dashboard** (`/dashboard`) menampilkan metrik aktual dari PostgreSQL, status kesiapan layanan (PostgreSQL, Webhook n8n, Google Gemini AI), lamaran terbaru, serta riwayat eksekusi n8n beserta tombol **Coba ulang** untuk tugas berstatus `GAGAL` (maksimal 3 kali percobaan).
- Panduan singkat juga tersedia di dalam aplikasi pada menu **Bantuan** (`/bantuan`).
