import assert from "node:assert/strict";
import test from "node:test";
import { validasiMasukanPelamar, validasiPaginasiPelamar } from "../src/validasi/pelamar";

test("membersihkan dan menormalkan data pelamar", () => {
  assert.deepEqual(
    validasiMasukanPelamar({
      nama: "  Siti Contoh ",
      alamatEmail: " SITI@example.test ",
      nomorTelepon: "+62 812-3456",
    }),
    {
      id: null,
      nama: "Siti Contoh",
      alamatEmail: "siti@example.test",
      nomorTelepon: "+62 812-3456",
    },
  );
});

test("menolak data pelamar yang tidak valid atau berisi kolom asing", () => {
  assert.throws(() => validasiMasukanPelamar({ nama: " " }), /Nama pelamar/);
  assert.throws(() => validasiMasukanPelamar({ nama: "Siti", alamatEmail: "bukan-email" }), /Alamat email/);
  assert.throws(() => validasiMasukanPelamar({ nama: "Siti", kataSandi: "rahasia" }), /kolom yang tidak didukung/);
});

test("menerima pelamar anonim tanpa mengarang nama", () => {
  assert.deepEqual(
    validasiMasukanPelamar({}),
    { id: null, nama: null, alamatEmail: null, nomorTelepon: null },
  );
});

test("menerima identifier pelamar stabil untuk pengiriman ulang yang idempoten", () => {
  const id = "97a68090-1ed5-48be-8fbd-5b642664e589";
  assert.equal(validasiMasukanPelamar({ id }).id, id);
  assert.throws(() => validasiMasukanPelamar({ id: "tidak-valid" }), /Identifier pelamar/);
});

test("membatasi parameter daftar pelamar", () => {
  assert.deepEqual(
    validasiPaginasiPelamar(new URL("http://lokal/api/pelamar?halaman=2&batas=10&cari=Siti")),
    { halaman: 2, batas: 10, cari: "Siti", lewati: 10 },
  );
  assert.throws(
    () => validasiPaginasiPelamar(new URL("http://lokal/api/pelamar?batas=1000")),
    /maksimal 100/,
  );
});
