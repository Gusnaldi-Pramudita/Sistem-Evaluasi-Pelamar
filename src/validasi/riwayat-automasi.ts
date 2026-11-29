const polaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const polaKunci = /^[A-Za-z0-9._:-]{16,128}$/;
const kodeKesalahanDiizinkan = new Set([
  "INPUT_INVALIDO",
  "DOKUMEN_TIDAK_VALID",
  "DATA_TIDAK_DITEMUKAN",
  "LAYANAN_AI_TIDAK_TERSEDIA",
  "LAYANAN_AI_TIMEOUT",
  "RESPONS_AI_TIDAK_VALID",
  "KESALAHAN_INTERNAL",
]);

export function validasiPerubahanRiwayatAutomasi(nilai: unknown) {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    throw new Error("Isi permintaan harus berupa objek JSON.");
  }
  const data = nilai as Record<string, unknown>;
  if (Object.keys(data).some((kunci) =>
    ![
      "idLamaran",
      "idKorelasi",
      "kunciIdempotensi",
      "status",
      "kodeKesalahan",
      "idEksekusiN8n",
      "namaAlurKerja",
    ].includes(kunci)
  )) {
    throw new Error("Permintaan memuat kolom yang tidak didukung.");
  }
  if (data.idLamaran !== undefined && data.idLamaran !== null &&
      (typeof data.idLamaran !== "string" || !polaUuid.test(data.idLamaran))) {
    throw new Error("Identifier lamaran tidak valid.");
  }
  if (data.idLamaran == null &&
      (data.status !== "GAGAL" || typeof data.idEksekusiN8n !== "string")) {
    throw new Error("Kegagalan tanpa lamaran wajib menyertakan ID eksekusi n8n.");
  }
  if (typeof data.idKorelasi !== "string" || !polaKunci.test(data.idKorelasi)) {
    throw new Error("ID korelasi tidak valid.");
  }
  if (typeof data.kunciIdempotensi !== "string" || !polaKunci.test(data.kunciIdempotensi)) {
    throw new Error("Kunci idempotensi tidak valid.");
  }
  if (data.status !== "SEDANG_BERJALAN" && data.status !== "GAGAL") {
    throw new Error("Status automasi tidak diizinkan.");
  }
  if (
    data.status === "GAGAL" &&
    (typeof data.kodeKesalahan !== "string" || !kodeKesalahanDiizinkan.has(data.kodeKesalahan))
  ) {
    throw new Error("Kode kesalahan automasi tidak valid.");
  }
  if (data.status === "SEDANG_BERJALAN" && data.kodeKesalahan !== undefined) {
    throw new Error("Kode kesalahan hanya dapat dikirim untuk status GAGAL.");
  }
  if (data.idEksekusiN8n !== undefined &&
      (typeof data.idEksekusiN8n !== "string" ||
        !/^[A-Za-z0-9._:-]{1,128}$/.test(data.idEksekusiN8n))) {
    throw new Error("Identifier eksekusi n8n tidak valid.");
  }
  if (data.idLamaran == null && typeof data.namaAlurKerja !== "string") {
    throw new Error("Nama workflow wajib untuk kegagalan tanpa lamaran.");
  }
  if (data.namaAlurKerja !== undefined &&
      (typeof data.namaAlurKerja !== "string" || !data.namaAlurKerja.trim() || data.namaAlurKerja.length > 160)) {
    throw new Error("Nama workflow tidak valid.");
  }
  return {
    idLamaran: typeof data.idLamaran === "string" ? data.idLamaran.toLowerCase() : null,
    idKorelasi: data.idKorelasi,
    kunciIdempotensi: data.kunciIdempotensi,
    status: data.status,
    kodeKesalahan: typeof data.kodeKesalahan === "string" ? data.kodeKesalahan : null,
    idEksekusiN8n: typeof data.idEksekusiN8n === "string" ? data.idEksekusiN8n : null,
    namaAlurKerja: typeof data.namaAlurKerja === "string" ? data.namaAlurKerja.trim() : null,
  };
}

export function validasiMasukanPercobaanUlang(nilai: unknown) {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    throw new Error("Isi permintaan harus berupa objek JSON.");
  }
  const data = nilai as Record<string, unknown>;
  if (Object.keys(data).some((kunci) => !["idLamaran", "kunciIdempotensi"].includes(kunci))) {
    throw new Error("Permintaan memuat kolom yang tidak didukung.");
  }
  if (typeof data.idLamaran !== "string" || !polaUuid.test(data.idLamaran)) {
    throw new Error("Identifier lamaran tidak valid.");
  }
  if (typeof data.kunciIdempotensi !== "string" || !polaKunci.test(data.kunciIdempotensi)) {
    throw new Error("Kunci idempotensi tidak valid.");
  }
  return { idLamaran: data.idLamaran.toLowerCase(), kunciIdempotensi: data.kunciIdempotensi };
}
