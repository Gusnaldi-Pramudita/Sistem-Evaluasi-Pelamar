const polaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function validasiMasukanTinjauanHR(nilai: unknown) {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    throw new Error("Isi permintaan harus berupa objek JSON.");
  }
  const data = nilai as Record<string, unknown>;
  if (Object.keys(data).some((kunci) => !["idLamaran", "keputusan", "catatan"].includes(kunci))) {
    throw new Error("Permintaan memuat kolom yang tidak didukung.");
  }
  if (typeof data.idLamaran !== "string" || !polaUuid.test(data.idLamaran)) {
    throw new Error("Identifier lamaran tidak valid.");
  }
  let keputusan: "DITERIMA" | "DITOLAK" | "DITINJAU_ULANG";
  switch (data.keputusan) {
    case "DITERIMA":
    case "DITOLAK":
    case "DITINJAU_ULANG":
      keputusan = data.keputusan;
      break;
    default:
      throw new Error("Keputusan tinjauan harus DITERIMA, DITOLAK, atau DITINJAU_ULANG.");
  }
  let catatan: string | null = null;
  if (data.catatan !== undefined && data.catatan !== null && data.catatan !== "") {
    if (typeof data.catatan !== "string" || data.catatan.length > 4000) {
      throw new Error("Catatan tinjauan maksimal 4.000 karakter.");
    }
    catatan = data.catatan.trim() || null;
  }
  return {
    idLamaran: data.idLamaran.toLowerCase(),
    keputusan,
    catatan,
  };
}
