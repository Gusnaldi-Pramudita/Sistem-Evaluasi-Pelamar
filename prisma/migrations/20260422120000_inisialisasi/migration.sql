-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "StatusLamaran" AS ENUM ('MENUNGGU', 'SEDANG_DIPROSES', 'MENUNGGU_TINJAUAN_HR', 'DIJADWALKAN_WAWANCARA', 'DITERIMA', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusDokumen" AS ENUM ('BELUM_DIVALIDASI', 'VALID', 'TIDAK_VALID', 'GAGAL_DIEKSTRAKSI');

-- CreateEnum
CREATE TYPE "StatusEvaluasi" AS ENUM ('MENUNGGU', 'SEDANG_DIPROSES', 'BERHASIL', 'GAGAL');

-- CreateEnum
CREATE TYPE "StatusAutomasi" AS ENUM ('MENUNGGU', 'SEDANG_BERJALAN', 'BERHASIL', 'GAGAL', 'PERCOBAAN_ULANG', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "KeputusanTinjauan" AS ENUM ('MENUNGGU', 'DITERIMA', 'DITOLAK', 'DITINJAU_ULANG');

-- CreateTable
CREATE TABLE "peran" (
    "id" UUID NOT NULL,
    "kode" VARCHAR(40) NOT NULL,
    "nama" VARCHAR(80) NOT NULL,
    "izin" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diperbarui_pada" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "peran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengguna" (
    "id" UUID NOT NULL,
    "nama" VARCHAR(80) NOT NULL,
    "username" VARCHAR(32) NOT NULL,
    "hash_kata_sandi" VARCHAR(255) NOT NULL,
    "id_peran" UUID NOT NULL,
    "izin" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "wajib_ganti_kata_sandi" BOOLEAN NOT NULL DEFAULT true,
    "versi_sesi" INTEGER NOT NULL DEFAULT 0,
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diperbarui_pada" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pengguna_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pelamar" (
    "id" UUID NOT NULL,
    "nama" VARCHAR(160) NOT NULL,
    "alamat_email" VARCHAR(254),
    "nomor_telepon" VARCHAR(32),
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diperbarui_pada" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pelamar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "posisi_pekerjaan" (
    "id" UUID NOT NULL,
    "nama" VARCHAR(120) NOT NULL,
    "uraian" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diperbarui_pada" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "posisi_pekerjaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lamaran" (
    "id" UUID NOT NULL,
    "id_pelamar" UUID NOT NULL,
    "id_posisi" UUID NOT NULL,
    "status" "StatusLamaran" NOT NULL DEFAULT 'MENUNGGU',
    "kunci_idempotensi" VARCHAR(128),
    "dikirim_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diperbarui_pada" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "lamaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dokumen_pelamar" (
    "id" UUID NOT NULL,
    "id_lamaran" UUID NOT NULL,
    "nama_asli" VARCHAR(255) NOT NULL,
    "kunci_penyimpanan" VARCHAR(512) NOT NULL,
    "tipe_media" VARCHAR(100) NOT NULL,
    "ukuran_byte" BIGINT NOT NULL,
    "sha256" CHAR(64) NOT NULL,
    "status" "StatusDokumen" NOT NULL DEFAULT 'BELUM_DIVALIDASI',
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dokumen_pelamar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kriteria_evaluasi" (
    "id" UUID NOT NULL,
    "id_posisi" UUID NOT NULL,
    "nama" VARCHAR(120) NOT NULL,
    "uraian" TEXT NOT NULL,
    "wajib" BOOLEAN NOT NULL DEFAULT false,
    "bobot" DECIMAL(5,2),
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kriteria_evaluasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hasil_evaluasi" (
    "id" UUID NOT NULL,
    "id_lamaran" UUID NOT NULL,
    "status" "StatusEvaluasi" NOT NULL DEFAULT 'MENUNGGU',
    "ringkasan" TEXT,
    "bukti_kualifikasi" JSONB,
    "informasi_belum_tersedia" JSONB,
    "pertanyaan_wawancara" JSONB,
    "penyedia_model" VARCHAR(80),
    "nama_model" VARCHAR(120),
    "id_korelasi" VARCHAR(128),
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hasil_evaluasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tinjauan_hr" (
    "id" UUID NOT NULL,
    "id_lamaran" UUID NOT NULL,
    "id_peninjau" UUID NOT NULL,
    "keputusan" "KeputusanTinjauan" NOT NULL DEFAULT 'MENUNGGU',
    "catatan" TEXT,
    "ditinjau_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tinjauan_hr_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "riwayat_automasi" (
    "id" UUID NOT NULL,
    "id_lamaran" UUID,
    "nama_alur_kerja" VARCHAR(160) NOT NULL,
    "id_korelasi" VARCHAR(128) NOT NULL,
    "kunci_idempotensi" VARCHAR(128) NOT NULL,
    "status" "StatusAutomasi" NOT NULL DEFAULT 'MENUNGGU',
    "jumlah_percobaan" INTEGER NOT NULL DEFAULT 0,
    "ringkasan_kesalahan" VARCHAR(500),
    "dimulai_pada" TIMESTAMPTZ(3),
    "selesai_pada" TIMESTAMPTZ(3),
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "riwayat_automasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "log_aktivitas" (
    "id" UUID NOT NULL,
    "id_pengguna" UUID,
    "tindakan" VARCHAR(120) NOT NULL,
    "jenis_entitas" VARCHAR(80) NOT NULL,
    "id_entitas" VARCHAR(128),
    "id_korelasi" VARCHAR(128),
    "metadata" JSONB,
    "dibuat_pada" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_aktivitas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "peran_kode_key" ON "peran"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "peran_nama_key" ON "peran"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "pengguna_username_key" ON "pengguna"("username");

-- CreateIndex
CREATE INDEX "pengguna_id_peran_aktif_idx" ON "pengguna"("id_peran", "aktif");

-- CreateIndex
CREATE INDEX "pelamar_nama_idx" ON "pelamar"("nama");

-- CreateIndex
CREATE INDEX "pelamar_alamat_email_idx" ON "pelamar"("alamat_email");

-- CreateIndex
CREATE UNIQUE INDEX "posisi_pekerjaan_nama_key" ON "posisi_pekerjaan"("nama");

-- CreateIndex
CREATE INDEX "posisi_pekerjaan_aktif_nama_idx" ON "posisi_pekerjaan"("aktif", "nama");

-- CreateIndex
CREATE UNIQUE INDEX "lamaran_kunci_idempotensi_key" ON "lamaran"("kunci_idempotensi");

-- CreateIndex
CREATE INDEX "lamaran_status_dikirim_pada_idx" ON "lamaran"("status", "dikirim_pada");

-- CreateIndex
CREATE INDEX "lamaran_id_pelamar_dikirim_pada_idx" ON "lamaran"("id_pelamar", "dikirim_pada");

-- CreateIndex
CREATE INDEX "lamaran_id_posisi_status_idx" ON "lamaran"("id_posisi", "status");

-- CreateIndex
CREATE UNIQUE INDEX "dokumen_pelamar_kunci_penyimpanan_key" ON "dokumen_pelamar"("kunci_penyimpanan");

-- CreateIndex
CREATE INDEX "dokumen_pelamar_id_lamaran_dibuat_pada_idx" ON "dokumen_pelamar"("id_lamaran", "dibuat_pada");

-- CreateIndex
CREATE INDEX "dokumen_pelamar_status_idx" ON "dokumen_pelamar"("status");

-- CreateIndex
CREATE INDEX "kriteria_evaluasi_id_posisi_wajib_idx" ON "kriteria_evaluasi"("id_posisi", "wajib");

-- CreateIndex
CREATE UNIQUE INDEX "kriteria_evaluasi_id_posisi_nama_key" ON "kriteria_evaluasi"("id_posisi", "nama");

-- CreateIndex
CREATE INDEX "hasil_evaluasi_id_lamaran_dibuat_pada_idx" ON "hasil_evaluasi"("id_lamaran", "dibuat_pada");

-- CreateIndex
CREATE INDEX "hasil_evaluasi_status_dibuat_pada_idx" ON "hasil_evaluasi"("status", "dibuat_pada");

-- CreateIndex
CREATE INDEX "tinjauan_hr_id_lamaran_ditinjau_pada_idx" ON "tinjauan_hr"("id_lamaran", "ditinjau_pada");

-- CreateIndex
CREATE INDEX "tinjauan_hr_id_peninjau_ditinjau_pada_idx" ON "tinjauan_hr"("id_peninjau", "ditinjau_pada");

-- CreateIndex
CREATE UNIQUE INDEX "riwayat_automasi_kunci_idempotensi_key" ON "riwayat_automasi"("kunci_idempotensi");

-- CreateIndex
CREATE INDEX "riwayat_automasi_status_dibuat_pada_idx" ON "riwayat_automasi"("status", "dibuat_pada");

-- CreateIndex
CREATE INDEX "riwayat_automasi_id_korelasi_idx" ON "riwayat_automasi"("id_korelasi");

-- CreateIndex
CREATE INDEX "log_aktivitas_jenis_entitas_id_entitas_dibuat_pada_idx" ON "log_aktivitas"("jenis_entitas", "id_entitas", "dibuat_pada");

-- CreateIndex
CREATE INDEX "log_aktivitas_id_pengguna_dibuat_pada_idx" ON "log_aktivitas"("id_pengguna", "dibuat_pada");

-- AddForeignKey
ALTER TABLE "pengguna" ADD CONSTRAINT "pengguna_id_peran_fkey" FOREIGN KEY ("id_peran") REFERENCES "peran"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lamaran" ADD CONSTRAINT "lamaran_id_pelamar_fkey" FOREIGN KEY ("id_pelamar") REFERENCES "pelamar"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lamaran" ADD CONSTRAINT "lamaran_id_posisi_fkey" FOREIGN KEY ("id_posisi") REFERENCES "posisi_pekerjaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen_pelamar" ADD CONSTRAINT "dokumen_pelamar_id_lamaran_fkey" FOREIGN KEY ("id_lamaran") REFERENCES "lamaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kriteria_evaluasi" ADD CONSTRAINT "kriteria_evaluasi_id_posisi_fkey" FOREIGN KEY ("id_posisi") REFERENCES "posisi_pekerjaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hasil_evaluasi" ADD CONSTRAINT "hasil_evaluasi_id_lamaran_fkey" FOREIGN KEY ("id_lamaran") REFERENCES "lamaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tinjauan_hr" ADD CONSTRAINT "tinjauan_hr_id_lamaran_fkey" FOREIGN KEY ("id_lamaran") REFERENCES "lamaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tinjauan_hr" ADD CONSTRAINT "tinjauan_hr_id_peninjau_fkey" FOREIGN KEY ("id_peninjau") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riwayat_automasi" ADD CONSTRAINT "riwayat_automasi_id_lamaran_fkey" FOREIGN KEY ("id_lamaran") REFERENCES "lamaran"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_aktivitas" ADD CONSTRAINT "log_aktivitas_id_pengguna_fkey" FOREIGN KEY ("id_pengguna") REFERENCES "pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;
