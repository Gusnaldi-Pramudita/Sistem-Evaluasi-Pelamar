import { validasiHasilEvaluasi } from "./hasil-evaluasi";

const polaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const polaKunciIdempotensi = /^[A-Za-z0-9._:-]{16,128}$/;

export function validasiMasukanPenyimpananEvaluasi(nilai: unknown) {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    throw new Error("Isi permintaan harus berupa objek JSON.");
  }
  const data = nilai as Record<string, unknown>;
  const kolomDiizinkan = new Set([
    "idLamaran",
    "idKorelasi",
    "kunciIdempotensi",
    "hasil",
    "penyediaModel",
    "namaModel",
    "idEksekusiN8n",
  ]);
  if (Object.keys(data).some((kunci) => !kolomDiizinkan.has(kunci))) {
    throw new Error("Permintaan memuat kolom yang tidak didukung.");
  }
  if (typeof data.idLamaran !== "string" || !polaUuid.test(data.idLamaran)) {
    throw new Error("Identifier lamaran tidak valid.");
  }
  if (typeof data.idKorelasi !== "string" || !polaKunciIdempotensi.test(data.idKorelasi)) {
    throw new Error("ID korelasi tidak valid.");
  }
  if (typeof data.kunciIdempotensi !== "string" || !polaKunciIdempotensi.test(data.kunciIdempotensi)) {
    throw new Error("Kunci idempotensi tidak valid.");
  }
  for (const [kunci, batas] of [["penyediaModel", 80], ["namaModel", 120]] as const) {
    if (data[kunci] !== undefined && (typeof data[kunci] !== "string" || data[kunci].length > batas)) {
      throw new Error(`Kolom ${kunci} tidak valid.`);
    }
    if (data.idEksekusiN8n !== undefined &&
        (typeof data.idEksekusiN8n !== "string" ||
          !/^[A-Za-z0-9._:-]{1,128}$/.test(data.idEksekusiN8n))) {
      throw new Error("Identifier eksekusi n8n tidak valid.");
    }
  }

  return {
    idLamaran: data.idLamaran.toLowerCase(),
    idKorelasi: data.idKorelasi,
    kunciIdempotensi: data.kunciIdempotensi,
    hasil: validasiHasilEvaluasi(data.hasil),
    penyediaModel: typeof data.penyediaModel === "string" ? data.penyediaModel : null,
    namaModel: typeof data.namaModel === "string" ? data.namaModel : null,
    idEksekusiN8n: typeof data.idEksekusiN8n === "string" ? data.idEksekusiN8n : null,
  };
}
