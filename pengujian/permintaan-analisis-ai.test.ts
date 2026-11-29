import assert from "node:assert/strict";
import test from "node:test";
import { validasiPermintaanAnalisisAI } from "../src/validasi/permintaan-analisis-ai";

const permintaanContoh = {
  idLamaran: "8d6a5afc-3a7e-4d61-9a0f-1337785a0abc",
  idKorelasi: "korelasi-sintetis-001",
  kunciIdempotensi: "lamaran-sintetis-001",
  cvText: "Teks CV sintetis untuk pengujian.",
  posisi: {
    id: "efad6587-a934-4c24-a0e5-5f5e38785db4",
    nama: "Analis Data",
    uraian: "Menganalisis data.",
    kriteria: [{ nama: "SQL", uraian: "Mampu menulis kueri SQL.", wajib: true }],
  },
};

test("menerima teks CV, posisi, dan kriteria yang terstruktur", () => {
  const hasil = validasiPermintaanAnalisisAI(permintaanContoh);
  assert.equal(hasil.idLamaran, permintaanContoh.idLamaran);
  assert.equal(hasil.posisi.kriteria[0].nama, "SQL");
});

test("menolak CV kosong, identifier salah, atau atribut permintaan asing", () => {
  assert.throws(() => validasiPermintaanAnalisisAI({ ...permintaanContoh, cvText: " " }), /Teks CV/);
  assert.throws(() => validasiPermintaanAnalisisAI({ ...permintaanContoh, idLamaran: "salah" }), /Identifier lamaran/);
  assert.throws(() => validasiPermintaanAnalisisAI({ ...permintaanContoh, skor: 100 }), /kolom yang tidak didukung/);
});
