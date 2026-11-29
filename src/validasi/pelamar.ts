export type MasukanPelamar = {
  id: string | null;
  nama: string | null;
  alamatEmail: string | null;
  nomorTelepon: string | null;
};

export function validasiMasukanPelamar(nilai: unknown): MasukanPelamar {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    throw new Error("Isi permintaan harus berupa objek JSON.");
  }
  const data = nilai as Record<string, unknown>;
  const kolomDiizinkan = new Set(["id", "nama", "alamatEmail", "nomorTelepon"]);
  if (Object.keys(data).some((kunci) => !kolomDiizinkan.has(kunci))) {
    throw new Error("Permintaan memuat kolom yang tidak didukung.");
  }
  let id: string | null = null;
  if (data.id !== undefined) {
    if (typeof data.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.id)) {
      throw new Error("Identifier pelamar tidak valid.");
    }
    id = data.id.toLowerCase();
  }
  let nama: string | null = null;
  if (data.nama !== undefined && data.nama !== null && data.nama !== "") {
    if (typeof data.nama !== "string") {
      throw new Error("Nama pelamar tidak valid.");
    }
    nama = data.nama.trim();
    if (!nama || nama.length > 160) {
      throw new Error("Nama pelamar harus berisi 1–160 karakter.");
    }
  }

  let alamatEmail: string | null = null;
  if (data.alamatEmail !== undefined && data.alamatEmail !== null && data.alamatEmail !== "") {
    if (
      typeof data.alamatEmail !== "string" ||
      data.alamatEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.alamatEmail.trim())
    ) {
      throw new Error("Alamat email tidak valid.");
    }
    alamatEmail = data.alamatEmail.trim().toLowerCase();
  }

  let nomorTelepon: string | null = null;
  if (data.nomorTelepon !== undefined && data.nomorTelepon !== null && data.nomorTelepon !== "") {
    if (
      typeof data.nomorTelepon !== "string" ||
      data.nomorTelepon.length > 32 ||
      !/^[+0-9().\-\s]{6,32}$/.test(data.nomorTelepon.trim())
    ) {
      throw new Error("Nomor telepon tidak valid.");
    }
    nomorTelepon = data.nomorTelepon.trim();
  }

  return { id, nama, alamatEmail, nomorTelepon };
}

export function validasiPaginasiPelamar(url: URL) {
  const nilaiHalaman = url.searchParams.get("halaman") ?? "1";
  const nilaiBatas = url.searchParams.get("batas") ?? "25";
  if (!/^[1-9]\d*$/.test(nilaiHalaman) || !/^[1-9]\d*$/.test(nilaiBatas)) {
    throw new Error("Parameter halaman dan batas harus berupa bilangan positif.");
  }
  const halaman = Number(nilaiHalaman);
  const batas = Number(nilaiBatas);
  if (halaman > 100_000 || batas > 100) {
    throw new Error("Halaman maksimal 100.000 dan batas maksimal 100.");
  }
  const cari = (url.searchParams.get("cari") ?? "").trim();
  if (cari.length > 120) {
    throw new Error("Pencarian maksimal 120 karakter.");
  }
  return { halaman, batas, cari, lewati: (halaman - 1) * batas };
}
