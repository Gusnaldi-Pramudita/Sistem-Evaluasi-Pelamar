import assert from "node:assert/strict";
import test from "node:test";
import { validasiMasukanPeluncuranEvaluasi } from "../src/validasi/peluncuran-evaluasi";

test("menerima lamaran dengan kunci idempotensi", () => {
  assert.deepEqual(
    validasiMasukanPeluncuranEvaluasi(
      { idLamaran: "8d6a5afc-3a7e-4d61-9a0f-1337785a0abc" },
      "lamaran-e2e-sintetis-001",
    ),
    {
      idLamaran: "8d6a5afc-3a7e-4d61-9a0f-1337785a0abc",
      kunciIdempotensi: "lamaran-e2e-sintetis-001",
    },
  );
});

test("menolak idempotensi yang hilang dan kolom permintaan asing", () => {
  assert.throws(
    () => validasiMasukanPeluncuranEvaluasi(
      { idLamaran: "8d6a5afc-3a7e-4d61-9a0f-1337785a0abc" },
      null,
    ),
    /Idempotency-Key wajib/,
  );
  assert.throws(
    () => validasiMasukanPeluncuranEvaluasi(
      { idLamaran: "8d6a5afc-3a7e-4d61-9a0f-1337785a0abc", nama: "Tidak didukung" },
      "lamaran-e2e-sintetis-001",
    ),
    /kolom yang tidak didukung/,
  );
});
