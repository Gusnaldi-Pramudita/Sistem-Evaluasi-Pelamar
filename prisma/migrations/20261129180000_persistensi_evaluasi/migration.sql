ALTER TABLE "pelamar"
  ALTER COLUMN "nama" DROP NOT NULL;

ALTER TABLE "hasil_evaluasi"
  ADD COLUMN "kunci_idempotensi" VARCHAR(128);

CREATE UNIQUE INDEX "hasil_evaluasi_kunci_idempotensi_key"
  ON "hasil_evaluasi"("kunci_idempotensi");
