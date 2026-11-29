import assert from "node:assert/strict";
import test from "node:test";
import { validasiMasukanPosisiPekerjaan } from "../src/validasi/posisi-pekerjaan";

test("membersihkan dan menerima data posisi yang valid", () => {
  assert.deepEqual(
    validasiMasukanPosisiPekerjaan({ nama: "  Analis Data ", uraian: "  Mengolah data.  " }),
    { nama: "Analis Data", uraian: "Mengolah data." },
  );
});

test("menolak data posisi kosong, terlalu panjang, atau dengan kolom asing", () => {
  assert.throws(() => validasiMasukanPosisiPekerjaan({ nama: " ", uraian: "Uraian" }), /Nama posisi/);
  assert.throws(() => validasiMasukanPosisiPekerjaan({ nama: "Analis", uraian: "x".repeat(10_001) }), /Uraian posisi/);
  assert.throws(() => validasiMasukanPosisiPekerjaan({ nama: "Analis", uraian: "Valid", skor: 100 }), /kolom yang tidak didukung/);
});
