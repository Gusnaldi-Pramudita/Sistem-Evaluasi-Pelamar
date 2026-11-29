const polaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const polaKunciIdempotensi = /^[A-Za-z0-9._:-]{16,128}$/;

export type MasukanLamaran = {
  idPelamar: string;
  idPosisi: string;
  kunciIdempotensi: string;
};

export function validasiMasukanLamaran(nilai: unknown, kunciIdempotensi: string | null): MasukanLamaran {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    throw new Error("Isi permintaan harus berupa objek JSON.");
  }
  const data = nilai as Record<string, unknown>;
  if (Object.keys(data).some((kunci) => kunci !== "idPelamar" && kunci !== "idPosisi")) {
    throw new Error("Permintaan memuat kolom yang tidak didukung.");
  }
  if (typeof data.idPelamar !== "string" || !polaUuid.test(data.idPelamar)) {
    throw new Error("Identifier pelamar tidak valid.");
  }
  if (typeof data.idPosisi !== "string" || !polaUuid.test(data.idPosisi)) {
    throw new Error("Identifier posisi tidak valid.");
  }
  if (!kunciIdempotensi || !polaKunciIdempotensi.test(kunciIdempotensi)) {
    throw new Error("Header Idempotency-Key wajib berisi 16–128 karakter yang valid.");
  }
  return {
    idPelamar: data.idPelamar.toLowerCase(),
    idPosisi: data.idPosisi.toLowerCase(),
    kunciIdempotensi,
  };
}
