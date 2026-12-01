# 09. Penjelasan Source Code Aktual (Seleva V2)

Dokumen ini menjelaskan modul-modul utama source code pada branch `pengembangan/sistem-evaluasi-pelamar-v2` dalam Bahasa Indonesia berdasarkan implementasi aktual (tanpa `node_modules`, `src/generated/prisma`, maupun `.next`). Nama fungsi/handler konvensi Next.js (`GET`, `POST`, `PATCH`, `page.tsx`, `route.ts`) dipertahankan sesuai aturan framework.

---

## 1. Tabel Ringkasan Modul Utama

| Nama file | Lokasi file | Fungsi file | Nama function utama | Parameter | Nilai keluaran | Hubungan dengan modul lain | Hubungan dengan PostgreSQL | Hubungan dengan n8n | Hubungan dengan Gemini AI |
|---|---|---|---|---|---|---|---|---|---|
| `route.ts` | `src/app/api/auth/login/route.ts` | Autentikasi pengguna & penerbitan cookie sesi `seleva_session` | `POST` | `request: Request` (JSON `username`, `password`) | `NextResponse` (`200` + cookie `HttpOnly`, atau `400`/`401`) | `lib/auth.ts`, `lib/user-store.ts`, `lib/permissions.ts` | Memvalidasi pengguna aktif pada tabel `pengguna` & `peran` via `user-store` | Tidak langsung | Tidak langsung |
| `auth.ts` | `src/lib/auth.ts` | Pembuatan dan verifikasi token sesi HMAC-SHA-256 serta proteksi halaman | `createSessionToken`, `getSessionUser`, `requirePermission` | `user`, `token: string \| undefined`, `permission: Permission` | `{ token, maxAge }`, `StoredUser \| null`, atau `redirect` | `lib/user-store.ts`, `lib/permissions.ts`, `autentikasi/otorisasi-api.ts` | Membaca akun & `versiSesi` dari `pengguna` melalui `user-store` | Tidak langsung | Tidak langsung |
| `otorisasi-api.ts` | `src/autentikasi/otorisasi-api.ts` | Pemeriksaan sesi dan izin RBAC di sisi server untuk seluruh Route Handler | `periksaIzinApi`, `periksaSalahSatuIzinApi` | `izin: Permission` / `daftarIzin: readonly Permission[]` | `{ pengguna }` atau `{ respons: NextResponse }` (`401`/`403`) | `lib/auth.ts`, seluruh route `/api/*` | Memvalidasi sesi pengguna aktif di PostgreSQL | Tidak langsung | Tidak langsung |
| `token-automasi.ts` | `src/autentikasi/token-automasi.ts` | Validasi header `X-Webhook-Token` dengan perbandingan constant-time (`timingSafeEqual`) | `validasiTokenAutomasi` | `permintaan: Request` | `boolean` | Dipanggil seluruh route `/api/automasi/*` dan `POST /api/evaluasi/hasil` | Tidak langsung | Memverifikasi panggilan masuk dari node HTTP Request n8n | Melindungi endpoint internal `/api/automasi/evaluasi-ai` |
| `route.ts` | `src/app/api/posisi-pekerjaan/route.ts` | Mengambil posisi pekerjaan aktif dan menyimpan posisi baru beserta persyaratan | `GET`, `POST` | `permintaan: Request` (JSON `{ nama, uraian }`) | `NextResponse` `{ posisi }` (`200`/`201`/`409`) | `otorisasi-api.ts`, `validasi/posisi-pekerjaan.ts`, `repositori/posisi-pekerjaan.ts` | Membaca/menulis tabel `posisi_pekerjaan` dan `log_aktivitas` | Data `posisi` dikirim ke n8n melalui `/api/automasi/lamaran/:id` | Uraian persyaratan posisi menjadi konteks prompt Gemini |
| `route.ts` | `src/app/api/lamaran/route.ts` | Mengambil daftar lamaran beserta relasi dan membuat lamaran secara idempoten | `GET`, `POST` | `permintaan: Request` (`Idempotency-Key`, `{ idPelamar, idPosisi }`) | `NextResponse` paginasi atau `{ lamaran, duplikat }` | `otorisasi-api.ts`, `validasi/lamaran.ts`, `repositori/lamaran.ts` | Membaca/menulis tabel `lamaran`, `pelamar`, `posisi_pekerjaan`, `log_aktivitas` | Menyediakan `idLamaran` sebagai kunci kerja n8n | Tidak langsung |
| `route.ts` | `src/app/api/lamaran/[id]/dokumen/route.ts` | Mengunggah CV PDF maksimal 4 MB dan mencegah duplikasi hash SHA-256 | `POST` | `permintaan: Request` (`multipart/form-data` `cv_file`), `params: { id }` | `NextResponse` `{ dokumen, duplikat }` (`201`/`200`/`400`/`413`) | `otorisasi-api.ts`, `validasi/dokumen-pelamar.ts`, `repositori/dokumen-pelamar.ts` | Menulis metadata, ukuran, SHA-256, dan kunci berkas ke `dokumen_pelamar` | Menyediakan berkas yang akan diunduh n8n | Sumber teks CV yang akan dianalisis Gemini |
| `dokumen-pelamar.ts` | `src/repositori/dokumen-pelamar.ts` | Menyimpan file PDF privat pada volume persisten dan memverifikasi kunci penyimpanan | `simpanDokumenPelamar`, `ambilDokumenPelamarUntukAutomasi` | `masukan: MasukanDokumen` / `idLamaran: string` | `{ dokumen, duplikat }` atau metadata + path absolut file | `app/api/lamaran/[id]/dokumen`, `app/api/automasi/lamaran/[id]/dokumen` | Transaksi Prisma pada `dokumen_pelamar` dan `log_aktivitas` | File dibaca dan dikirimkan ke node `Unduh Dokumen CV` n8n | Tidak langsung |
| `route.ts` | `src/app/api/automasi/lamaran/[id]/dokumen/route.ts` | Mengunduh CV PDF terverifikasi (cek ukuran & hash SHA-256) khusus untuk n8n | `GET` | `permintaan: Request`, `params: { id }` | `Response` biner `application/pdf` atau error `401`/`404`/`500` | `token-automasi.ts`, `repositori/dokumen-pelamar.ts` | Membaca metadata `dokumen_pelamar` untuk verifikasi integritas | Dipanggil langsung oleh node `Unduh Dokumen CV` pada workflow `Penerimaan Lamaran` | Menyediakan biner PDF untuk diekstrak teksnya sebelum ke Gemini |
| `route.ts` | `src/app/api/evaluasi/proses/route.ts` | Memulai riwayat automasi di DB lalu memicu webhook produksi n8n (`POST /webhook/evaluasi-cv`) | `POST` | `permintaan: Request` (`{ idLamaran }`, header `Idempotency-Key`) | `NextResponse` `202` (`SEDANG_BERJALAN`), `200` (duplikat), atau `502` (webhook gagal) | `otorisasi-api.ts`, `validasi/peluncuran-evaluasi.ts`, `repositori/riwayat-automasi.ts` | Menulis `riwayat_automasi`, memperbarui status `lamaran`, dan mencatat `log_aktivitas` | Mengirim `{ idLamaran, idKorelasi, kunciIdempotensi }` + `X-Webhook-Token` ke `http://automasi:5678/webhook/evaluasi-cv` | Memicu rangkaian workflow yang berakhir pada pemanggilan Gemini |
| `analisis-kualifikasi.ts` | `src/kecerdasan-buatan/analisis-kualifikasi.ts` | Memanggil Google Gemini API (kompatibel OpenAI Chat Completions), menangani rate limit/timeout/retry terbatas, dan memvalidasi JSON | `analisisKualifikasi`, `normalisasiEndpointChatCompletions`, `bacaKontenJawaban` | `masukan: PermintaanAnalisis` (`idLamaran`, `cvText`, `posisi`, dll.) | `{ hasil: HasilEvaluasiTervalidasi, penyediaModel, namaModel }` | `validasi/hasil-evaluasi.ts`, `validasi/permintaan-analisis-ai.ts`, `app/api/automasi/evaluasi-ai/route.ts` | Tidak langsung | Dipanggil tidak langsung lewat `/api/automasi/evaluasi-ai` | Mengirim HTTPS `POST` ke Gemini (`gemini-3.5-flash-lite`), memaksa JSON terstruktur, mencegah prompt injection |
| `route.ts` | `src/app/api/automasi/evaluasi-ai/route.ts` | Gerbang internal ber-token untuk menjalankan `analisisKualifikasi` dengan proteksi idempotensi | `POST` | `permintaan: Request` (JSON konteks posisi + `cvText`) | `NextResponse` `{ hasil, penyediaModel, namaModel, duplikat }` (`200`/`429`/`502`/`503`/`504`) | `token-automasi.ts`, `analisis-kualifikasi.ts`, `validasi/permintaan-analisis-ai.ts` | Mengecek `riwayat_automasi` & cache idempoten `hasil_evaluasi` | Dipanggil node `Jalankan Analisis Kualifikasi AI` | Menjembatani n8n dan Google Gemini secara server-side |
| `route.ts` | `src/app/api/evaluasi/hasil/route.ts` | Membaca daftar hasil evaluasi (`GET`) dan menyimpan hasil terstruktur dari n8n (`POST`) | `GET`, `POST` | `permintaan: Request` | `NextResponse` daftar hasil atau `{ hasil, duplikat }` | `otorisasi-api.ts`, `token-automasi.ts`, `validasi/penyimpanan-evaluasi.ts`, `repositori/hasil-evaluasi.ts` | Menulis `hasil_evaluasi`, memperbarui `lamaran` (`MENUNGGU_TINJAUAN_HR`), `riwayat_automasi` (`BERHASIL`), dan `log_aktivitas` | Dipanggil node `Simpan Hasil Evaluasi` | Menyimpan hasil JSON tervalidasi dari Gemini ke PostgreSQL |
| `riwayat-automasi.ts` | `src/repositori/riwayat-automasi.ts` | Mengelola siklus hidup automasi, statistik, pencatatan gagal, dan retry maksimal 3 kali | `ambilDaftarRiwayatAutomasi`, `catatPerubahanRiwayatAutomasi`, `mulaiEvaluasiLamaran`, `siapkanPercobaanUlang` | Parameter daftar / perubahan status / masukan mulai/ulang | Statistik + daftar eksekusi, atau status terbaru transaksi Prisma | `app/api/automasi/riwayat`, `app/api/automasi/ulangi`, `app/api/evaluasi/proses` | Mengelola tabel `riwayat_automasi`, `lamaran`, `dokumen_pelamar`, `log_aktivitas` | Menyimpan `idEksekusiN8n` dan menerima laporan kegagalan dari n8n | Tidak memanggil Gemini ulang secara otomatis bila sudah `BERHASIL` |
| `route.ts` | `src/app/api/tinjauan-hr/route.ts` | Membaca riwayat tinjauan dan menyimpan keputusan eksplisit HR | `GET`, `POST` | `permintaan: Request` (`{ idLamaran, keputusan, catatan }`) | `NextResponse` daftar tinjauan atau `{ tinjauan }` (`201`) | `otorisasi-api.ts`, `validasi/tinjauan-hr.ts`, `repositori/tinjauan-hr.ts` | Menulis `tinjauan_hr`, memperbarui `lamaran.status`, mencatat `log_aktivitas` | Dapat diverifikasi melalui `/api/automasi/tinjauan/:idLamaran` | Menegaskan bahwa keputusan akhir milik HR, bukan AI |
| `route.ts` | `src/app/api/statistik-dashboard/route.ts` | Menyediakan metrik agregat aktual PostgreSQL dan status kesiapan integrasi sistem | `GET` | Tidak ada (berbasis sesi `dashboard:view`) | `{ statistik: {...}, sistem: {...} }` | `otorisasi-api.ts`, `konfigurasi/basis-data.ts`, `DashboardClient.tsx` | Menjalankan 8 query `count()` dalam satu `$transaction` Prisma | Memeriksa flag konfigurasi webhook | Memeriksa flag `aiTerkonfigurasi` tanpa mengekspos API key |
| `ekspor-csv.ts` | `src/utilitas/ekspor-csv.ts` | Menetralkan karakter awal rumus spreadsheet (`=`, `+`, `-`, `@`) untuk mencegah CSV formula injection | `amankanNilaiCsv` | `nilai: string \| number` | `string` ter-quote yang aman | Dipakai oleh `RingkasanClient.tsx` | Tidak langsung | Tidak langsung | Tidak langsung |
| `EvaluasiClient.tsx` | `src/app/(workspace)/evaluasi/EvaluasiClient.tsx` | Antarmuka pembuatan posisi cepat, input data pelamar opsional, upload PDF batch, dan pemantauan progres | `EvaluasiClient`, `prosesItem`, `tungguAutomasi` | `{ canSubmit, canCreatePosition }` | Elemen JSX halaman Evaluasi CV | `AppProvider.tsx` (`refreshApplicants`) | Mengirim data ke `/api/posisi-pekerjaan`, `/api/pelamar`, `/api/lamaran`, `/api/lamaran/:id/dokumen` | Memicu `/api/evaluasi/proses` dan memantau `/api/automasi/riwayat` | Menampilkan status hingga hasil Gemini tersimpan di PostgreSQL |
| `DashboardClient.tsx` | `src/app/(workspace)/dashboard/DashboardClient.tsx` | Menampilkan metrik PostgreSQL aktual, kesiapan integrasi, lamaran terbaru, pemantauan automasi, dan tombol coba ulang | `DashboardClient`, `ambilStatistik`, `cobaUlang` | `{ canEvaluate, canViewAutomations }` | Elemen JSX halaman Dashboard | `AppProvider.tsx`, `ApplicantAvatar.tsx` | Mengambil data dari `/api/statistik-dashboard`, `/api/lamaran`, `/api/automasi/riwayat` | Memicu `/api/automasi/ulangi` untuk job berstatus `GAGAL` (< 3 percobaan) | Menampilkan indikator kesiapan layanan AI tanpa rahasia |
| `RingkasanClient.tsx` | `src/app/(workspace)/ringkasan/RingkasanClient.tsx` | Menampilkan tabel lamaran, filter pencarian/posisi, ekspor CSV aman, dan modal bukti evaluasi + tinjauan HR | `RingkasanClient`, `handleSaveReview`, `handleExportCSV` | `{ canExport, canReview }` | Elemen JSX halaman Ringkasan Hasil | `AppProvider.tsx`, `EvaluationDetailModal.tsx`, `ekspor-csv.ts` | Memuat hasil evaluasi dari PostgreSQL dan menyimpan tinjauan HR ke `tinjauan_hr` | Menampilkan status automasi terkini | Menampilkan bukti kualifikasi, aspek verifikasi, informasi belum tersedia, dan pertanyaan wawancara dari Gemini |

---

## 2. Potongan Source Code Aktual dan Penjelasannya

### A. Integrasi Google Gemini API (`src/kecerdasan-buatan/analisis-kualifikasi.ts`)

```ts
export function normalisasiEndpointChatCompletions(alamatMentah: string): URL {
  let url: URL;
  try {
    url = new URL(alamatMentah.trim());
  } catch {
    throw new KesalahanLayananAI("URL penyedia AI tidak valid.", "KONFIGURASI");
  }
  if (url.protocol !== "https:") {
    throw new KesalahanLayananAI("URL penyedia AI harus menggunakan HTTPS.", "KONFIGURASI");
  }
  const jalur = url.pathname.replace(/\/+$/, "");
  if (!jalur.endsWith("/chat/completions")) {
    url.pathname = `${jalur}/chat/completions`;
  } else {
    url.pathname = jalur;
  }
  return url;
}
```

**Penjelasan:** Fungsi ini memvalidasi bahwa endpoint AI menggunakan protokol `HTTPS` dan memastikan path berakhir tepat pada `/chat/completions` tanpa terjadi duplikasi path apabila pengguna mengisi base URL ataupun endpoint penuh. Pemanggilan Gemini API dilakukan server-side menggunakan `fetch` dengan header `Authorization: Bearer`, `temperature: 0`, `response_format: { type: "json_object" }`, timeout `30_000` ms per percobaan, penanganan khusus kode `429` (`BATAS_LAJU`), serta retry terbatas maksimal 2 kali hanya untuk error transien (`429`, `502`, `503`, atau timeout).

---

### B. Peluncuran Evaluasi dan Proteksi Idempotensi (`src/app/api/evaluasi/proses/route.ts`)

```ts
    const respons = await fetch(process.env.N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Webhook-Token": process.env.N8N_WEBHOOK_TOKEN,
      },
      body: JSON.stringify({
        idLamaran: masukan.idLamaran,
        idKorelasi,
        kunciIdempotensi: masukan.kunciIdempotensi,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(batasWaktuWebhookMilidetik),
    });
```

**Penjelasan:** Sebelum memanggil webhook n8n (`http://automasi:5678/webhook/evaluasi-cv`), handler terlebih dahulu memeriksa izin `evaluation:submit`, memvalidasi JSON dan `Idempotency-Key`, lalu memanggil `repositori.mulaiEvaluasiLamaran()` dalam transaksi PostgreSQL. Jika permintaan dengan kunci idempotensi yang sama dikirim ulang, server mengembalikan status `duplikat: true` tanpa memicu eksekusi ganda. Apabila webhook gagal atau timeout, status `GAGAL` langsung dicatat ke `riwayat_automasi` sehingga tidak ada status sukses palsu.

---

### C. Penyimpanan Hasil Evaluasi dan Pembaruan Status (`src/repositori/hasil-evaluasi.ts`)

```ts
      const evaluasi = await transaksi.hasilEvaluasi.create({
        data: {
          idLamaran: lamaran.id,
          kunciIdempotensi: masukan.kunciIdempotensi,
          status: StatusEvaluasi.BERHASIL,
          ringkasan: masukan.hasil.ringkasan_ai,
          evaluasiLengkap: masukan.hasil.evaluasi_lengkap,
          buktiKualifikasi: dataBukti,
          informasiBelumTersedia: masukan.hasil.informasi_belum_tersedia,
          pertanyaanWawancara: masukan.hasil.pertanyaan_wawancara,
          penyediaModel: masukan.penyediaModel,
          namaModel: masukan.namaModel,
          idKorelasi: masukan.idKorelasi,
        },
        select: { id: true, idLamaran: true, status: true, dibuatPada: true },
      });
```

**Penjelasan:** Dalam satu transaksi `Serializable`, hasil ekstraksi Gemini disimpan ke tabel `hasil_evaluasi`, status lamaran diperbarui menjadi `MENUNGGU_TINJAUAN_HR` (bila belum ada keputusan final `DITERIMA`/`DITOLAK`), entri `riwayat_automasi` diperbarui menjadi `BERHASIL` lengkap dengan `idEksekusiN8n`, dan `log_aktivitas` mencatat jejak audit.

---

### D. Tinjauan Akhir oleh HR (`src/repositori/tinjauan-hr.ts`)

```ts
    const statusLamaran = keputusan === "DITERIMA"
      ? StatusLamaran.DITERIMA
      : keputusan === "DITOLAK"
        ? StatusLamaran.DITOLAK
        : StatusLamaran.MENUNGGU_TINJAUAN_HR;
    await transaksi.lamaran.update({ where: { id: lamaran.id }, data: { status: statusLamaran } });
```

**Penjelasan:** Keputusan akhir (`DITERIMA`, `DITOLAK`, atau `DITINJAU_ULANG`) hanya dapat dibuat oleh pengguna berwenang melalui `/api/tinjauan-hr`. Record disimpan bersama `idPeninjau`, `catatan`, dan pembaruan status pada tabel `lamaran` serta `log_aktivitas`.

---

### E. Pengamanan Berkas CV Privat & Verifikasi Integritas (`src/repositori/dokumen-pelamar.ts`)

```ts
  const hash = createHash("sha256").update(masukan.bytes).digest("hex");
  const direktori = direktoriDokumen();
  await mkdir(direktori, { recursive: true, mode: 0o700 });
  const kunciPenyimpanan = `${randomUUID()}.pdf`;
  const lokasi = path.join(direktori, kunciPenyimpanan);
  await writeFile(lokasi, masukan.bytes, { flag: "wx", mode: 0o600 });
```

**Penjelasan:** File CV PDF disimpan di luar folder publik (`/app/storage/documents` pada volume `volume-dokumen-pelamar`) dengan nama acak UUID, hak akses `0600`, dan hash SHA-256 yang dicatat di PostgreSQL. Ketika n8n mengunduh berkas melalui `/api/automasi/lamaran/:id/dokumen`, server memeriksa kecocokan panjang byte dan SHA-256 sebelum mengirim stream PDF.
