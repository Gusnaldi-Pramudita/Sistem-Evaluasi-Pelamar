# Data Demonstrasi Sintetis (Fiktif) — Seleva V2

> **PERINGATAN DATA SINTETIS:** Seluruh nama, alamat email, nomor telepon, riwayat pendidikan, pengalaman kerja, dan berkas CV PDF di dalam folder `data-demonstrasi/` adalah **100% data fiktif/sintetis** yang dibuat khusus untuk keperluan demonstrasi dan pengujian sistem. Tidak ada data pribadi pelamar nyata di dalam repositori ini.

---

## 1. Daftar Posisi Pekerjaan & Persyaratan (Siap Salin ke Aplikasi)

### Posisi 1 — IT Support
- **Nama posisi:** `IT Support`
- **Persyaratan dan uraian pekerjaan:**
```text
Membutuhkan IT Support Specialist untuk menangani dukungan teknis pengguna internal dan pemeliharaan perangkat keras/lunak.
Persyaratan:
1. Pendidikan minimal D3/S1 Teknik Informatika, Sistem Informasi, atau bidang terkait.
2. Pengalaman minimal 1-2 tahun sebagai IT Support / Helpdesk.
3. Menguasai instalasi dan troubleshooting sistem operasi Windows 10/11, macOS, serta dasar Linux.
4. Memahami dasar jaringan komputer (TCP/IP, DNS, DHCP, Wi-Fi, VPN) dan manajemen Active Directory.
5. Mampu mendokumentasikan tiket insiden dan berkomunikasi dengan baik kepada pengguna non-teknis.
6. Nilai tambah: pengalaman sistem ticketing (Jira Service Management/GLPI) atau sertifikasi CompTIA A+.
```

### Posisi 2 — Network Engineer
- **Nama posisi:** `Network Engineer`
- **Persyaratan dan uraian pekerjaan:**
```text
Membutuhkan Network Engineer untuk merancang, mengonfigurasi, dan memantau infrastruktur jaringan perusahaan.
Persyaratan:
1. Pendidikan minimal S1 Teknik Informatika, Teknik Telekomunikasi, atau setara.
2. Pengalaman minimal 2-3 tahun mengelola jaringan LAN/WAN skala menengah-besar.
3. Menguasai konfigurasi router dan switch (Cisco IOS / MikroTik), VLAN, STP, OSPF, dan BGP.
4. Berpengalaman mengonfigurasi firewall, VPN site-to-site, serta network monitoring (Zabbix/Prometheus/Grafana).
5. Memahami keamanan jaringan, segmentasi subnet, dan analisis paket jaringan (Wireshark).
6. Nilai tambah: sertifikasi CCNA, MTCNA, atau pengalaman automasi jaringan.
```

---

## 2. Tiga Profil Pelamar Fiktif & Berkas CV PDF Sintetis

| No | Nama Pelamar Fiktif | Email Sintetis | Nomor Telepon Sintetis | Target Posisi Demo | Berkas CV PDF |
|---|---|---|---|---|---|
| 1 | `Raka Pratama (Sintetis)` | `raka.pratama@contoh.invalid` | `+628110000101` | `IT Support` | `data-demonstrasi/cv-sintetis-1-it-support.pdf` |
| 2 | `Nadia Kusuma (Sintetis)` | `nadia.kusuma@contoh.invalid` | `+628110000102` | `Network Engineer` | `data-demonstrasi/cv-sintetis-2-network-engineer.pdf` |
| 3 | `Dimas Saputra (Sintetis)` | `dimas.saputra@contoh.invalid` | `+628110000103` | `IT Support` | `data-demonstrasi/cv-sintetis-3-it-support-parsial.pdf` |

---

## 3. Skenario Evaluasi dan Tinjauan HR Saat Presentasi

### Skenario A — Kualifikasi Sesuai Persyaratan (`Raka Pratama` → `IT Support`)
- **Tujuan demo:** Menunjukkan ekstraksi fakta lengkap oleh **Google Gemini (`gemini-3.5-flash-lite`)** melalui workflow aktif **n8n** dan penyimpanannya ke PostgreSQL.
- **Hal yang diperhatikan pada modal detail:**
  - *Bukti yang ditemukan:* S1 Sistem Informasi, pengalaman 2 tahun IT Support, troubleshooting Windows/Linux, Active Directory, TCP/IP/VPN, ticketing GLPI, sertifikasi CompTIA A+.
  - *Aspek yang perlu diverifikasi / informasi belum tersedia:* misalnya detail SLA penyelesaian insiden atau pengalaman macOS jika tidak tertulis di CV.
  - **Keputusan HR demonstrasi:** Pilih `Diterima oleh HR` dengan catatan misalnya *"Bukti pengalaman helpdesk dan Active Directory sesuai kebutuhan tim; lanjut ke wawancara teknis."*

### Skenario B — Posisi Teknis Jaringan (`Nadia Kusuma` → `Network Engineer`)
- **Tujuan demo:** Menunjukkan bahwa sistem membandingkan CV dengan persyaratan posisi **Network Engineer** secara spesifik (bukan penilaian generik).
- **Hal yang diperhatikan pada modal detail:**
  - *Bukti yang ditemukan:* S1 Teknik Telekomunikasi, pengalaman 3 tahun Network Engineer, Cisco IOS, MikroTik, VLAN, OSPF, BGP, firewall, VPN, Zabbix/Grafana, Wireshark, sertifikasi CCNA.
  - *Pertanyaan wawancara:* Pertanyaan teknis netral seputar troubleshooting BGP/OSPF atau segmentasi VLAN.
  - **Keputusan HR demonstrasi:** Pilih `Perlu ditinjau ulang` atau `Diterima oleh HR` sesuai skenario yang ingin diperlihatkan kepada dosen.

### Skenario C — Informasi Parsial & Prinsip Non-Diskriminasi (`Dimas Saputra` → `IT Support`)
- **Tujuan demo:** Menunjukkan bahwa Gemini **tidak mengarang fakta**, tidak memberi skor otomatis, dan memisahkan informasi yang **belum tersedia** di CV agar HR dapat memverifikasinya saat wawancara.
- **Hal yang diperhatikan pada modal detail:**
  - CV hanya mencantumkan pendidikan D3 dan pengalaman magang laboratorium komputer selama 6 bulan, tanpa pengalaman Active Directory atau VPN.
  - *Informasi belum tersedia:* pengalaman kerja penuh waktu, manajemen Active Directory, VPN, sistem ticketing.
  - **Keputusan HR demonstrasi:** Pilih `Perlu ditinjau ulang` atau `Ditolak oleh HR` oleh **manusia (HR)**—menegaskan bahwa keputusan seleksi bukan dilakukan oleh AI.
