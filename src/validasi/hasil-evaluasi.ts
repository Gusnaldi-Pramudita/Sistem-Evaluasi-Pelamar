export type HasilEvaluasiTervalidasi = {
  ringkasan_ai: string;
  kelebihan: string[];
  kekurangan: string[];
  evaluasi_lengkap: string;
  informasi_belum_tersedia: string[];
  pertanyaan_wawancara: string[];
  nama?: string;
  avatarUrl?: string;
};

function berbentukObjek(nilai: unknown): nilai is Record<string, unknown> {
  return typeof nilai === "object" && nilai !== null && !Array.isArray(nilai);
}

function daftarTeksValid(nilai: unknown): nilai is string[] {
  return Array.isArray(nilai) &&
    nilai.length <= 50 &&
    nilai.every((item) => typeof item === "string" && item.trim().length > 0 && item.length <= 4000);
}

export function validasiHasilEvaluasi(nilai: unknown): HasilEvaluasiTervalidasi {
  const pertama = Array.isArray(nilai) ? nilai[0] : nilai;
  if (!berbentukObjek(pertama)) {
    throw new Error("Respons AI tidak memiliki format evaluasi yang valid.");
  }

  const isi = pertama.data ?? pertama.result ?? pertama.output ?? pertama.body;
  const data = berbentukObjek(isi) ? isi : pertama;
  if (
    typeof data.ringkasan_ai !== "string" ||
    !data.ringkasan_ai.trim() ||
    data.ringkasan_ai.length > 4000 ||
    !daftarTeksValid(data.kelebihan) ||
    !daftarTeksValid(data.kekurangan) ||
    typeof data.evaluasi_lengkap !== "string" ||
    !data.evaluasi_lengkap.trim() ||
    data.evaluasi_lengkap.length > 20_000 ||
    (data.informasi_belum_tersedia !== undefined &&
      !daftarTeksValid(data.informasi_belum_tersedia)) ||
    (data.pertanyaan_wawancara !== undefined &&
      !daftarTeksValid(data.pertanyaan_wawancara))
  ) {
    throw new Error("Respons AI tidak memiliki bukti evaluasi terstruktur yang valid.");
  }

  const nilaiAvatar = data.foto_url ?? data.url_foto ?? data.avatar_url ?? data.image_url ?? data.photo_url ?? data.avatarUrl ?? data.photoUrl ?? data.photo ?? data.image;
  const avatarUrl = typeof nilaiAvatar === "string" && /^https?:\/\//i.test(nilaiAvatar)
    ? nilaiAvatar
    : undefined;
  const nilaiNama = data.nama ?? data.nama_pelamar ?? data.name;

  return {
    ringkasan_ai: data.ringkasan_ai,
    kelebihan: data.kelebihan,
    kekurangan: data.kekurangan,
    evaluasi_lengkap: data.evaluasi_lengkap,
    informasi_belum_tersedia: data.informasi_belum_tersedia ?? [],
    pertanyaan_wawancara: data.pertanyaan_wawancara ?? [],
    nama: typeof nilaiNama === "string" && nilaiNama.trim() ? nilaiNama.trim() : undefined,
    avatarUrl,
  };
}
