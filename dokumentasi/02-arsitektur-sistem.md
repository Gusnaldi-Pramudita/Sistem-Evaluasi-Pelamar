# 02. Arsitektur Sistem dan Diagram Aktual (Seleva V2)

Dokumen ini memvisualisasikan arsitektur dan alur sistem **Seleva V2** sesuai implementasi aktual pada branch `pengembangan/sistem-evaluasi-pelamar-v2`.

> **Indeks Seluruh 11 Diagram Wajib:**
> 1. Use Case Diagram *(bagian 1 di bawah)*
> 2. Activity Diagram *(bagian 2 di bawah)*
> 3. Sequence Diagram *(bagian 3 di bawah)*
> 4. Class Diagram *(bagian 4 di bawah)*
> 5. Entity Relationship Diagram (ERD) → [05-basis-data.md](./05-basis-data.md)
> 6. Data Flow Diagram (DFD) Level 0 *(bagian 5 di bawah)*
> 7. Data Flow Diagram (DFD) Level 1 *(bagian 6 di bawah)*
> 8. Flowchart Sistem *(bagian 7 di bawah)*
> 9. Diagram Arsitektur Aplikasi *(bagian 8 di bawah)*
> 10. Diagram Arsitektur Docker *(bagian 9 di bawah)*
> 11. Diagram Workflow n8n → [08-automasi-n8n.md](./08-automasi-n8n.md)

---

## 1. Use Case Diagram

```mermaid
flowchart LR
  admin["Super Admin"] --> ucLogin["Login & Kelola Sesi"]
  admin --> ucUser["Manajemen User & RBAC"]
  admin --> ucPosisi["Kelola Posisi & Persyaratan"]
  hr["HR Evaluator"] --> ucLogin
  hr --> ucPosisi
  hr --> ucUpload["Input Pelamar & Upload CV PDF"]
  hr --> ucEval["Picu Evaluasi Kualifikasi"]
  hr --> ucHasil["Lihat Bukti & Ekspor CSV"]
  hr --> ucTinjau["Simpan Keputusan Akhir HR"]
  hr --> ucMonitor["Pantau & Retry Automasi"]
  viewer["Viewer"] --> ucLogin
  viewer --> ucHasil
  viewer --> ucMonitor
  ucEval --> n8n["Automasi n8n"]
  n8n --> gemini["Google Gemini API"]
```

---

## 2. Activity Diagram Evaluasi Lamaran

```mermaid
flowchart TD
  mulai(["Mulai"]) --> auth{"Sesi dan izin sah?"}
  auth -- "Tidak" --> tolak["Respons HTTP 401 / 403"]
  auth -- "Ya" --> posisi["Pilih atau buat posisi pekerjaan"]
  posisi --> simpanData["Simpan pelamar, lamaran (Idempotency-Key), dan CV PDF"]
  simpanData --> cekKunci{"Kunci idempotensi baru?"}
  cekKunci -- "Tidak" --> duplikat["Kembalikan status duplikat"]
  cekKunci -- "Ya" --> kirimWebhook["Kirim POST webhook ke n8n dengan X-Webhook-Token"]
  kirimWebhook --> unduhPdf["n8n unduh konteks & PDF dari aplikasi:3000"]
  unduhPdf --> ekstrak["n8n ekstrak teks PDF"]
  ekstrak --> panggilGemini["Backend panggil Google Gemini API (gemini-3.5-flash-lite)"]
  panggilGemini --> validasi{"Structured JSON valid?"}
  validasi -- "Tidak" --> catatGagal["n8n lapor status GAGAL ke /api/automasi/riwayat"]
  validasi -- "Ya" --> simpanHasil["Simpan ke hasil_evaluasi & status BERHASIL"]
  simpanHasil --> tinjauHR["HR meninjau bukti & menyimpan keputusan akhir"]
  tinjauHR --> selesai(["Selesai"])
```

---

## 3. Sequence Diagram Alur End-to-End

```mermaid
sequenceDiagram
  actor HR as HR / Admin
  participant UI as Antarmuka Next.js
  participant API as API Backend Next.js
  participant DB as PostgreSQL (evaluasi_pelamar)
  participant VOL as Volume Dokumen
  participant N8N as Workflow n8n
  participant GEM as Google Gemini API

  HR->>UI: Login, buat posisi, isi pelamar, pilih CV PDF
  UI->>API: POST /api/pelamar & POST /api/lamaran (Idempotency-Key)
  API->>DB: Simpan pelamar, lamaran, dan log_aktivitas
  UI->>API: POST /api/lamaran/:id/dokumen (PDF <= 4 MB)
  API->>VOL: Simpan PDF terenkripsi nama UUID
  API->>DB: Simpan metadata & SHA-256 ke dokumen_pelamar
  UI->>API: POST /api/evaluasi/proses
  API->>DB: Catat riwayat_automasi (SEDANG_BERJALAN)
  API->>N8N: POST /webhook/evaluasi-cv (+ X-Webhook-Token)
  N8N-->>API: HTTP 200 onReceived
  API-->>UI: HTTP 202 SEDANG_BERJALAN
  N8N->>API: GET /api/automasi/lamaran/:id & .../dokumen
  API->>VOL: Verifikasi SHA-256 & baca PDF
  API-->>N8N: Stream PDF + konteks posisi
  N8N->>N8N: Ekstraksi Teks CV (PDF)
  N8N->>API: POST /api/automasi/evaluasi-ai
  API->>GEM: HTTPS POST Chat Completions (JSON mode)
  GEM-->>API: Structured JSON bukti kualifikasi
  API-->>N8N: Hasil tervalidasi
  N8N->>API: POST /api/evaluasi/hasil
  API->>DB: Simpan hasil_evaluasi, update lamaran & riwayat_automasi
  HR->>UI: Buka /ringkasan -> Lihat bukti dan tinjau
  UI->>API: POST /api/tinjauan-hr (DITERIMA / DITOLAK / DITINJAU_ULANG)
  API->>DB: Simpan tinjauan_hr & perbarui status lamaran
```

---

## 4. Class Diagram Model Domain

```mermaid
classDiagram
  Peran "1" --> "0..*" Pengguna : memiliki
  Pengguna "1" --> "0..*" TinjauanHR : meninjau
  Pengguna "1" --> "0..*" LogAktivitas : mencatat
  Pelamar "1" --> "0..*" Lamaran : mengajukan
  PosisiPekerjaan "1" --> "0..*" Lamaran : membuka
  PosisiPekerjaan "1" --> "0..*" KriteriaEvaluasi : memiliki
  Lamaran "1" --> "0..*" DokumenPelamar : melampirkan
  Lamaran "1" --> "0..*" HasilEvaluasi : menghasilkan
  Lamaran "1" --> "0..*" TinjauanHR : ditinjau
  Lamaran "1" --> "0..*" RiwayatAutomasi : menjalankan

  class Peran {
    +UUID id
    +String kode
    +String nama
    +String[] izin
  }
  class Pengguna {
    +UUID id
    +String nama
    +String username
    +String hashKataSandi
    +Boolean aktif
    +Int versiSesi
  }
  class Pelamar {
    +UUID id
    +String nama
    +String alamatEmail
    +String nomorTelepon
  }
  class PosisiPekerjaan {
    +UUID id
    +String nama
    +String uraian
    +Boolean aktif
  }
  class Lamaran {
    +UUID id
    +StatusLamaran status
    +String kunciIdempotensi
    +DateTime dikirimPada
  }
  class DokumenPelamar {
    +UUID id
    +String namaAsli
    +String kunciPenyimpanan
    +BigInt ukuranByte
    +String sha256
    +StatusDokumen status
  }
  class HasilEvaluasi {
    +UUID id
    +StatusEvaluasi status
    +String ringkasan
    +String evaluasiLengkap
    +Json buktiKualifikasi
    +Json informasiBelumTersedia
    +Json pertanyaanWawancara
    +String penyediaModel
    +String namaModel
  }
  class TinjauanHR {
    +UUID id
    +KeputusanTinjauan keputusan
    +String catatan
    +DateTime ditinjauPada
  }
  class RiwayatAutomasi {
    +UUID id
    +String namaAlurKerja
    +String idKorelasi
    +String idEksekusiN8n
    +StatusAutomasi status
    +Int jumlahPercobaan
    +String ringkasanKesalahan
  }
```

---

## 5. Data Flow Diagram (DFD) Level 0 (Diagram Konteks)

```mermaid
flowchart LR
  hr["HR / Administrator"] -->|Kredensial, Posisi, Data Pelamar, CV PDF, Keputusan HR| sistem(("0.0 Sistem Seleva V2"))
  sistem -->|Dashboard, Ringkasan Bukti Kualifikasi, Ekspor CSV, Status Automasi| hr
  sistem -->|Teks CV Tidak Tepercaya + Persyaratan Posisi| gemini["Google Gemini API"]
  gemini -->|Structured JSON Ekstraksi Fakta| sistem
  dba["Administrator Basis Data (DBeaver)"] -->|Query SQL Read/Inspect| sistem
```

---

## 6. Data Flow Diagram (DFD) Level 1

```mermaid
flowchart TD
  hr["HR / Administrator"] --> p1(("1.0 Autentikasi & RBAC"))
  p1 --> d1[("D1: pengguna & peran")]
  hr --> p2(("2.0 Manajemen Posisi & Lamaran"))
  p2 --> d2[("D2: posisi_pekerjaan, pelamar, lamaran")]
  hr --> p3(("3.0 Penyimpanan Dokumen CV"))
  p3 --> d3[("D3: dokumen_pelamar + Volume PDF")]
  p2 --> p4(("4.0 Orkestrasi Workflow n8n"))
  p3 --> p4
  p4 --> d4[("D4: riwayat_automasi & automasi_n8n")]
  p4 --> p5(("5.0 Layanan AI Google Gemini"))
  p5 --> gemini["Google Gemini API"]
  gemini --> p5
  p5 --> p6(("6.0 Persistensi Hasil & Dashboard"))
  p6 --> d5[("D5: hasil_evaluasi & log_aktivitas")]
  hr --> p7(("7.0 Tinjauan & Keputusan HR"))
  d5 --> p7
  p7 --> d6[("D6: tinjauan_hr & status lamaran")]
  d5 --> hr
```

---

## 7. Flowchart Sistem

```mermaid
flowchart TD
  A(["Pengguna buka http://localhost:3000"]) --> B{"Sudah login?"}
  B -- "Tidak" --> C["Redirect ke /login"]
  C --> D["Validasi username & scrypt password"]
  D --> B
  B -- "Ya" --> E["Buka /dashboard (metrik aktual PostgreSQL)"]
  E --> F["Buka /evaluasi -> Buat/pilih posisi & upload PDF"]
  F --> G["Simpan lamaran + PDF -> Picu webhook n8n"]
  G --> H["n8n ekstrak PDF -> Panggil Google Gemini API"]
  H --> I{"Ekstraksi & JSON valid?"}
  I -- "Tidak" --> J["Catat GAGAL di riwayat_automasi -> Opsi Coba Ulang (maks 3x)"]
  I -- "Ya" --> K["Simpan ke hasil_evaluasi & set status MENUNGGU_TINJAUAN_HR"]
  K --> L["HR buka /ringkasan -> Lihat bukti & simpan keputusan HR"]
  L --> M(["Selesai: data tersimpan persisten & diaudit"])
```

---

## 8. Diagram Arsitektur Aplikasi (Next.js App Router)

```mermaid
flowchart TB
  subgraph Client["Lapisan Presentasi (React 19 / Tailwind CSS 4)"]
    UI_Login["/login"]
    UI_Dash["/dashboard (DashboardClient)"]
    UI_Eval["/evaluasi (EvaluasiClient)"]
    UI_Ring["/ringkasan (RingkasanClient + Modal)"]
    UI_Set["/pengaturan, /users, /bantuan"]
    CTX["AppProvider Context"]
  end

  subgraph API["Lapisan Route Handler & Keamanan (Next.js Server)"]
    AUTH["otorisasi-api.ts & token-automasi.ts"]
    VAL["src/validasi/* (Validator Payload & Hasil AI)"]
    ROUTES["src/app/api/* (auth, posisi, pelamar, lamaran, evaluasi, tinjauan, automasi, statistik)"]
  end

  subgraph Domain["Lapisan Bisnis, AI & Persistensi"]
    AI["analisis-kualifikasi.ts (Google Gemini HTTPS fetch)"]
    REPO["src/repositori/* (Prisma 7 + Adapter pg)"]
    CSV["ekspor-csv.ts"]
  end

  Client --> ROUTES
  ROUTES --> AUTH
  ROUTES --> VAL
  ROUTES --> AI
  ROUTES --> REPO
  UI_Ring --> CSV
```

---

## 9. Diagram Arsitektur Docker Compose

```mermaid
flowchart LR
  browser["Browser Windows (Host Loopback)"] -->|"127.0.0.1:3000"| app["Container: aplikasi (Next.js / Node 24.11.1)"]
  browser -->|"127.0.0.1:5678"| n8n["Container: automasi (n8n 2.49.8)"]
  dbeaver["DBeaver Windows (Host Loopback)"] -->|"127.0.0.1:5432"| db["Container: basis-data (PostgreSQL 18.2)"]

  subgraph Net["jaringan-evaluasi-pelamar (Bridge Internal)"]
    app -->|"basis-data:5432 (evaluasi_aplikasi)"| db
    n8n -->|"basis-data:5432 (automasi_n8n)"| db
    mig["Container: migrasi (Exited 0)"] -->|"basis-data:5432 (evaluasi_migrator)"| db
    app <-->|"http://automasi:5678 <-> http://aplikasi:3000"| n8n
  end

  app -->|"HTTPS /v1beta/openai/chat/completions"| gemini["Google Gemini API (Eksternal)"]
  app --> volDoc[("volume-dokumen-pelamar")]
  n8n --> volN8n[("volume-automasi")]
  db --> volDb[("volume-basis-data")]
```

---

## Referensi Diagram Terkait

- **Entity Relationship Diagram (ERD):** tersedia di [05-basis-data.md](./05-basis-data.md).
- **Diagram Workflow n8n:** tersedia di [08-automasi-n8n.md](./08-automasi-n8n.md).
