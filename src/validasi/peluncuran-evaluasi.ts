const polaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const polaKunciIdempotensi = /^[A-Za-z0-9._:-]{16,128}$/;

export function validasiMasukanPeluncuranEvaluasi(nilai: unknown, kunciIdempotensi: string | null) {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    throw new Error("Isi permintaan harus berupa objek JSON.");
  }
  const data = nilai as Record<string, unknown>;
  if (Object.keys(data).some((kunci) => kunci !== "idLamaran")) {
    throw new Error("Permintaan memuat kolom yang tidak didukung.");
  }
  if (typeof data.idLamaran !== "string" || !polaUuid.test(data.idLamaran)) {
    throw new Error("Identifier lamaran tidak valid.");
  }
  if (!kunciIdempotensi || !polaKunciIdempotensi.test(kunciIdempotensi)) {
    throw new Error("Header Idempotency-Key wajib berisi 16–128 karakter yang valid.");
  }
  return { idLamaran: data.idLamaran.toLowerCase(), kunciIdempotensi };
}
