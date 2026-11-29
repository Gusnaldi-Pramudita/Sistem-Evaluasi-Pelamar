import assert from "node:assert/strict";
import test from "node:test";
import { validasiPerubahanRiwayatAutomasi } from "../src/validasi/riwayat-automasi";

test("mencatat kegagalan workflow tanpa lamaran hanya dengan ID eksekusi", () => {
  const masukan = {
    namaAlurKerja: "Penanganan Kesalahan Automasi",
    idKorelasi: "korelasi-n8n:workflow-123",
    idEksekusiN8n: "123",
    kunciIdempotensi: "kesalahan-n8n:workflow:123",
    status: "GAGAL",
    kodeKesalahan: "KESALAHAN_INTERNAL",
  };

  assert.deepEqual(validasiPerubahanRiwayatAutomasi(masukan), {
    ...masukan,
    idLamaran: null,
  });
});

test("menolak kegagalan workflow tanpa ID eksekusi atau kode kesalahan yang aman", () => {
  const dasar = {
    namaAlurKerja: "Penanganan Kesalahan Automasi",
    idKorelasi: "korelasi-n8n:workflow-123",
    kunciIdempotensi: "kesalahan-n8n:workflow:123",
    status: "GAGAL",
    kodeKesalahan: "KESALAHAN_INTERNAL",
  };

  assert.throws(() => validasiPerubahanRiwayatAutomasi(dasar), /ID eksekusi n8n/);
  assert.throws(() => validasiPerubahanRiwayatAutomasi({
    ...dasar,
    idEksekusiN8n: "123",
    kodeKesalahan: "isi-CV-tidak-boleh-dicatat",
  }), /Kode kesalahan automasi tidak valid/);
});
