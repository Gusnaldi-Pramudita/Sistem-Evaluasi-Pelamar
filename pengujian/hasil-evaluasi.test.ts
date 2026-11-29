import assert from "node:assert/strict";
import test from "node:test";
import { validasiHasilEvaluasi } from "../src/validasi/hasil-evaluasi";

test("menerima bukti evaluasi terstruktur tanpa skor atau rekomendasi", () => {
  const hasil = validasiHasilEvaluasi([{
    data: {
      ringkasan_ai: "Pengalaman tercantum dalam CV.",
      kelebihan: ["Menguasai TypeScript, berdasarkan CV."],
      kekurangan: ["Durasi pengalaman belum disebutkan."],
      evaluasi_lengkap: "Periksa kembali bukti dengan CV asli.",
      informasi_belum_tersedia: ["Durasi pengalaman"],
      pertanyaan_wawancara: ["Dapatkah pelamar menjelaskan proyek tersebut?"],
      skor: 98,
      rekomendasi: "Diterima",
    },
  }]);

  assert.equal(hasil.informasi_belum_tersedia[0], "Durasi pengalaman");
  assert.equal(hasil.pertanyaan_wawancara[0], "Dapatkah pelamar menjelaskan proyek tersebut?");
  assert.equal("skor" in hasil, false);
  assert.equal("rekomendasi" in hasil, false);
});

test("menolak respons tanpa bukti evaluasi yang wajib", () => {
  assert.throws(() => validasiHasilEvaluasi({ skor: 90, rekomendasi: "Diterima" }), /bukti evaluasi terstruktur/);
});

test("menolak field tambahan dengan tipe yang tidak valid", () => {
  assert.throws(() => validasiHasilEvaluasi({
    ringkasan_ai: "Ringkasan",
    kelebihan: [],
    kekurangan: [],
    evaluasi_lengkap: "Evaluasi",
    pertanyaan_wawancara: "bukan-daftar",
  }), /bukti evaluasi terstruktur/);
});

test("menolak respons yang melampaui batas struktur", () => {
  assert.throws(() => validasiHasilEvaluasi({
    ringkasan_ai: "Ringkasan",
    kelebihan: Array.from({ length: 51 }, () => "Bukti"),
    kekurangan: [],
    evaluasi_lengkap: "Evaluasi",
  }), /bukti evaluasi terstruktur/);
});
