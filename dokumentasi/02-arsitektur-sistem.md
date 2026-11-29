# 02. Arsitektur Sistem Aktual

## Komponen dan tanggung jawab

- **Aplikasi Next.js** (`aplikasi:3000`): UI, autentikasi sesi, API, validasi, service AI, repository Prisma, dan dashboard aktual.
- **PostgreSQL** (`basis-data:5432`): database aplikasi `evaluasi_pelamar` dan database n8n `automasi_n8n` dengan role terpisah.
- **n8n** (`automasi:5678`): webhook, ekstraksi PDF, orkestrasi AI, pencatatan hasil, serta test sink notifikasi.
- **Volume dokumen**: menyimpan PDF; PostgreSQL hanya menyimpan metadata, hash, dan kunci berkas.
- **Provider AI**: HTTPS kompatibel OpenAI Chat Completions, hanya dipanggil server-side setelah dikonfigurasi.

Port aplikasi dan editor n8n hanya terikat ke loopback host; PostgreSQL tidak dipublikasikan.

## Diagram use case

```mermaid
flowchart LR
  hr[HR berwenang] --> login[Masuk dan mengelola sesi]
  hr --> posisi[Mengelola posisi pekerjaan]
  hr --> lamaran[Melihat pelamar dan lamaran]
  hr --> evaluasi[Meminta ekstraksi bukti kualifikasi]
  hr --> hasil[Meninjau ringkasan dan bukti AI]
  hr --> keputusan[Menyimpan keputusan HR]
  hr --> monitor[Memantau status automasi]
  aplikasi[Aplikasi] --> n8n[n8n]
  n8n --> ai[Penyedia AI terkonfigurasi]
  aplikasi --> db[(PostgreSQL)]
  n8n --> db
```

## Diagram aktivitas evaluasi

```mermaid
flowchart TD
  mulai([Mulai]) --> auth{Sesi dan izin sah?}
  auth -- Tidak --> tolak[Respons 401 atau 403]
  auth -- Ya --> data[Simpan lamaran dan dokumen]
  data --> kunci{Kunci idempotensi baru?}
  kunci -- Tidak --> duplikat[Kembalikan status duplikat]
  kunci -- Ya --> kirim[Kirim webhook n8n]
  kirim --> cv[Unduh dan ekstrak PDF]
  cv --> ai[AI menyajikan bukti faktual]
  ai --> validasi{Structured JSON valid?}
  validasi -- Tidak --> gagal[Catat status gagal]
  validasi -- Ya --> simpan[Simpan hasil pada PostgreSQL]
  simpan --> hr[HR meninjau dan memutuskan]
  hr --> selesai([Selesai])
```

## Diagram sequence

```mermaid
sequenceDiagram
  actor HR
  participant UI as Antarmuka
  participant API as Aplikasi/API
  participant DB as PostgreSQL
  participant N8N as n8n
  participant AI as Provider AI
  HR->>UI: Minta evaluasi lamaran
  UI->>API: POST /api/evaluasi/proses + sesi
  API->>DB: Validasi lamaran, idempotensi, dan status
  API->>N8N: POST /webhook/evaluasi-cv + token
  N8N->>API: GET konteks dan dokumen privat
  API->>DB: Baca metadata lamaran/dokumen
  N8N->>AI: CV sebagai data tidak tepercaya + konteks posisi
  AI-->>N8N: Structured JSON bukti kualifikasi
  N8N->>API: POST /api/evaluasi/hasil
  API->>DB: Simpan hasil dan riwayat
  HR->>UI: Tinjau bukti dan keputusan
  UI->>API: POST /api/tinjauan-hr
  API->>DB: Simpan keputusan HR
```

## Diagram class/domain

```mermaid
classDiagram
  Peran "1" --> "0..*" Pengguna
  Pengguna "1" --> "0..*" TinjauanHR
  Pengguna "1" --> "0..*" LogAktivitas
  Pelamar "1" --> "0..*" Lamaran
  PosisiPekerjaan "1" --> "0..*" Lamaran
  PosisiPekerjaan "1" --> "0..*" KriteriaEvaluasi
  Lamaran "1" --> "0..*" DokumenPelamar
  Lamaran "1" --> "0..*" HasilEvaluasi
  Lamaran "1" --> "0..*" TinjauanHR
  Lamaran "1" --> "0..*" RiwayatAutomasi
  class Pengguna { UUID id; String username; String hashKataSandi; Boolean aktif }
  class Pelamar { UUID id; String nama; String alamatEmail }
  class PosisiPekerjaan { UUID id; String nama; String uraian }
  class Lamaran { UUID id; UUID idPelamar; UUID idPosisi; StatusLamaran status }
  class HasilEvaluasi { UUID id; String ringkasan; Json buktiKualifikasi }
  class TinjauanHR { UUID id; KeputusanTinjauan keputusan; String catatan }
```

## Diagram aliran data

```mermaid
flowchart LR
  pdf[PDF sintetis/unggahan] --> volume[(Volume dokumen)]
  pdf --> validasi[Validasi format, ukuran, dan hash]
  validasi --> metadata[(Metadata PostgreSQL)]
  lamaran[Data lamaran dan posisi] --> api[Aplikasi API]
  metadata --> api
  api -->|token internal| workflow[Workflow n8n]
  volume -->|unduh terautentikasi| workflow
  workflow --> ekstrak[Ekstraksi teks PDF]
  ekstrak -->|data tidak tepercaya| provider[Provider AI]
  provider -->|JSON terstruktur| workflow
  workflow -->|hasil dan status| api
  api --> hasil[(Hasil dan riwayat PostgreSQL)]
  hasil --> hr[Dashboard HR]
  hr --> keputusan[Keputusan HR eksplisit]
  keputusan --> hasil
```

## Diagram alur sistem

```mermaid
flowchart TD
  browser[Browser HR] -->|HTTP localhost:3000| web[Next.js]
  web -->|Prisma adapter pg| appdb[(evaluasi_pelamar)]
  web -->|POST webhook + X-Webhook-Token| workflow[n8n]
  workflow -->|GET konteks/dokumen; POST hasil| web
  workflow -->|HTTPS; setelah konfigurasi| ai[Provider AI]
  workflow -->|PostgreSQL internal| n8ndb[(automasi_n8n)]
  web -->|PDF| dokumen[(volume-dokumen-pelamar)]
```

## Diagram jaringan Docker

```mermaid
flowchart LR
  browser[Host loopback] -->|127.0.0.1:3000| app[aplikasi:3000]
  browser -->|127.0.0.1:5678| n8n[automasi:5678]
  app -->|jaringan-evaluasi-pelamar:5432| db[basis-data:5432]
  n8n -->|jaringan-evaluasi-pelamar:5432| db
  app -->|jaringan-evaluasi-pelamar:5678| n8n
  app --> volume[(volume-dokumen-pelamar)]
  n8n --> workflow[(volume-automasi)]
  db --> storage[(volume-basis-data)]
```

ERD aktual dan detail kolom ada di [dokumentasi basis data](./05-basis-data.md); diagram alur n8n ada di [panduan n8n](./08-automasi-n8n.md).
