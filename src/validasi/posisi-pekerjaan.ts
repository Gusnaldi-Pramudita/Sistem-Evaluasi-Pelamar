export type MasukanPosisiPekerjaan = {
  nama: string;
  uraian: string;
};

export function validasiMasukanPosisiPekerjaan(nilai: unknown): MasukanPosisiPekerjaan {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    throw new Error("Isi permintaan harus berupa objek JSON.");
  }
  const data = nilai as Record<string, unknown>;
  if (Object.keys(data).some((kunci) => kunci !== "nama" && kunci !== "uraian")) {
    throw new Error("Permintaan memuat kolom yang tidak didukung.");
  }
  if (typeof data.nama !== "string" || typeof data.uraian !== "string") {
    throw new Error("Nama dan uraian posisi wajib diisi.");
  }
  const nama = data.nama.trim();
  const uraian = data.uraian.trim();
  if (!nama || nama.length > 120) {
    throw new Error("Nama posisi harus berisi 1–120 karakter.");
  }
  if (!uraian || uraian.length > 10_000) {
    throw new Error("Uraian posisi harus berisi 1–10.000 karakter.");
  }
  return { nama, uraian };
}
