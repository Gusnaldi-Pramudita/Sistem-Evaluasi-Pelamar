# 21. Backup dan Recovery

## Hasil aktual

`infrastruktur/skrip/cadangkan-basis-data.ps1` berhasil dijalankan pada Windows PowerShell 5.1. Snapshot privat disimpan di bawah `%LOCALAPPDATA%\Seleva\cadangan`, di luar repository. Script mencadangkan dump logis `evaluasi_pelamar` dan `automasi_n8n`, arsip volume n8n dan dokumen, schema/migrasi, Compose, Dockerfile, workflow JSON, serta salinan DPAPI untuk encryption key n8n. `.env`, `.env.local`, `.data`, dan nilai rahasia tidak disalin.

`infrastruktur/skrip/uji-pemulihan-scratch.ps1` berhasil memulihkan snapshot pada container/volume scratch bernama unik tanpa port host, tanpa menimpa database utama, dan tanpa menjalankan `down -v` pada project utama. Verifikasi pemulihan terakhir:

- Database aplikasi: 12 tabel termasuk `_prisma_migrations`; keempat migrasi Prisma valid.
- Database n8n: 180 tabel internal dan tiga workflow terdaftar.
- Arsip volume n8n: enam berkas dipulihkan.
- Volume dokumen pada waktu snapshot tidak berisi berkas; hasil restore juga nol berkas.
- Definisi workflow pada arsip konfigurasi: tiga.
- Credential n8n hanya dapat dipulihkan dengan `N8N_ENCRYPTION_KEY` yang sama.

Resource scratch dibersihkan oleh script setelah pemeriksaan. Database dan volume utama tidak dihapus atau direset. File backup berisi data sensitif bila database/dokumen kemudian berisi data nyata; jaga kontrol akses, retensi, dan enkripsi penyimpanan. Salinan DPAPI terikat pada akun Windows ini, sehingga encryption key juga perlu disimpan pada secret manager/media terenkripsi yang dapat dipulihkan.

## Strategi sebelum migrasi data

1. Buat backup file `.data/` dan `.env.local` secara terpisah ke lokasi terenkripsi dengan akses terbatas; script database sengaja tidak menyalinnya.
2. Jangan unggah data tersebut ke Git, issue tracker, atau penyimpanan bersama yang tidak disetujui.
3. Pertahankan file sumber sampai migrasi ke PostgreSQL selesai, jumlah record dan identifier diverifikasi, login/izin berhasil diuji, dan salinan backup terbukti dapat dibaca.
4. Jangan menyalin atau menghapus dokumen CV tanpa persetujuan dan lokasi terenkripsi yang ditentukan.
5. Untuk n8n, ekspor workflow yang benar-benar digunakan setelah ditemukan; rahasia dan credential harus tetap dikelola di n8n, bukan dalam JSON export.

## Penggunaan setelah Docker tersedia

Jalankan setelah service Compose sehat dan pastikan target backup berada pada disk terlindungi:

```powershell
.\infrastruktur\skrip\cadangkan-basis-data.ps1
```

```sh
sh infrastruktur/skrip/cadangkan-basis-data.sh
```

Script tidak menyalin `.env`, `.env.local`, atau `.data`; encryption key n8n diekspor sebagai berkas DPAPI terlindungi untuk akun Windows yang menjalankan script. Amankan dump/arsip dan simpan salinan key pada lokasi rahasia terpisah yang dapat dipulihkan.

- Buat dump kedua database dengan `pg_dump` di dalam konteks service PostgreSQL dan simpan hasil di direktori backup yang tidak berada di image/container.
- Cadangkan persistent volume dokumen dan n8n secara konsisten; amankan salinan encryption key n8n secara terpisah melalui secret manager atau media terenkripsi.
- Uji restore pada database dan volume terisolasi, bukan dengan menimpa data aktif.
- Tetapkan retensi, enkripsi, kontrol akses, dan uji pemulihan berkala sebelum penggunaan produksi.

Restore hanya boleh diuji pada lingkungan terisolasi dan tidak boleh menimpa database aktif. Gunakan script `uji-pemulihan-scratch.ps1`; jangan jalankan `docker compose down -v` atau mengubah volume utama. Backup n8n saja tidak cukup untuk membuka credential setelah pemulihan tanpa `N8N_ENCRYPTION_KEY` yang sama.
