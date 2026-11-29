import assert from "node:assert/strict";
import test from "node:test";
import { validasiMasukanLamaran } from "../src/validasi/lamaran";

const idPelamar = "8d6a5afc-3a7e-4d61-9a0f-1337785a0abc";
const idPosisi = "6a4e0d90-2039-4f4a-a7db-b55be8235234";

test("menerima lamaran dengan identifier dan kunci idempotensi valid", () => {
  assert.deepEqual(
    validasiMasukanLamaran({ idPelamar, idPosisi }, "uji-idempotensi-12345"),
    { idPelamar, idPosisi, kunciIdempotensi: "uji-idempotensi-12345" },
  );
});

test("menolak lamaran dengan identifier, kunci, atau kolom yang tidak valid", () => {
  assert.throws(() => validasiMasukanLamaran({ idPelamar: "x", idPosisi }, "uji-idempotensi-12345"), /Identifier pelamar/);
  assert.throws(() => validasiMasukanLamaran({ idPelamar, idPosisi }, "pendek"), /Idempotency-Key/);
  assert.throws(() => validasiMasukanLamaran({ idPelamar, idPosisi, status: "DITERIMA" }, "uji-idempotensi-12345"), /kolom yang tidak didukung/);
});
