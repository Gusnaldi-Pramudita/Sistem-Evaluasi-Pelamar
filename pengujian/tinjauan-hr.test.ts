import assert from "node:assert/strict";
import test from "node:test";
import { validasiMasukanTinjauanHR } from "../src/validasi/tinjauan-hr";

test("menerima dan membersihkan keputusan HR yang eksplisit", () => {
  assert.deepEqual(
    validasiMasukanTinjauanHR({
      idLamaran: "8d6a5afc-3a7e-4d61-9a0f-1337785a0abc",
      keputusan: "DITINJAU_ULANG",
      catatan: "  Perlu wawancara teknis. ",
    }),
    {
      idLamaran: "8d6a5afc-3a7e-4d61-9a0f-1337785a0abc",
      keputusan: "DITINJAU_ULANG",
      catatan: "Perlu wawancara teknis.",
    },
  );
});

test("menolak keputusan otomatis atau nilai tinjauan yang tidak valid", () => {
  assert.throws(() => validasiMasukanTinjauanHR({
    idLamaran: "8d6a5afc-3a7e-4d61-9a0f-1337785a0abc",
    keputusan: "MENUNGGU",
  }), /Keputusan tinjauan/);
  assert.throws(() => validasiMasukanTinjauanHR({
    idLamaran: "bukan-uuid",
    keputusan: "DITERIMA",
  }), /Identifier lamaran/);
});
