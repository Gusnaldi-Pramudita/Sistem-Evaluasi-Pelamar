const polaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const polaKunci = /^[A-Za-z0-9._:-]{16,128}$/;

function teksWajib(nilai: unknown, nama: string, batas: number) {
  if (typeof nilai !== "string" || !nilai.trim() || nilai.length > batas) {
    throw new Error(`${nama} wajib berisi maksimal ${batas} karakter.`);
  }
  return nilai.trim();
}

export function validasiPermintaanAnalisisAI(nilai: unknown) {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    throw new Error("Isi permintaan harus berupa objek JSON.");
  }
  const data = nilai as Record<string, unknown>;
  if (Object.keys(data).some((kunci) =>
    !["idLamaran", "idKorelasi", "kunciIdempotensi", "cvText", "posisi"].includes(kunci)
  )) {
    throw new Error("Permintaan memuat kolom yang tidak didukung.");
  }
  if (typeof data.idLamaran !== "string" || !polaUuid.test(data.idLamaran)) {
    throw new Error("Identifier lamaran tidak valid.");
  }
  if (typeof data.idKorelasi !== "string" || !polaKunci.test(data.idKorelasi)) {
    throw new Error("ID korelasi tidak valid.");
  }
  if (typeof data.kunciIdempotensi !== "string" || !polaKunci.test(data.kunciIdempotensi)) {
    throw new Error("Kunci idempotensi tidak valid.");
  }
  const cvText = teksWajib(data.cvText, "Teks CV", 180_000);
  if (typeof data.posisi !== "object" || data.posisi === null || Array.isArray(data.posisi)) {
    throw new Error("Informasi posisi pekerjaan tidak valid.");
  }
  const posisi = data.posisi as Record<string, unknown>;
  if (Object.keys(posisi).some((kunci) => !["id", "nama", "uraian", "kriteria"].includes(kunci))) {
    throw new Error("Informasi posisi memuat kolom yang tidak didukung.");
  }
  if (typeof posisi.id !== "string" || !polaUuid.test(posisi.id)) {
    throw new Error("Identifier posisi pekerjaan tidak valid.");
  }
  if (!Array.isArray(posisi.kriteria) || posisi.kriteria.length > 50) {
    throw new Error("Kriteria evaluasi tidak valid.");
  }
  const kriteria = posisi.kriteria.map((nilaiKriteria) => {
    if (typeof nilaiKriteria !== "object" || nilaiKriteria === null || Array.isArray(nilaiKriteria)) {
      throw new Error("Kriteria evaluasi tidak valid.");
    }
    const item = nilaiKriteria as Record<string, unknown>;
    if (Object.keys(item).some((kunci) => !["nama", "uraian", "wajib"].includes(kunci))) {
      throw new Error("Kriteria evaluasi memuat kolom yang tidak didukung.");
    }
    if (typeof item.wajib !== "boolean") {
      throw new Error("Status wajib pada kriteria tidak valid.");
    }
    return {
      nama: teksWajib(item.nama, "Nama kriteria", 120),
      uraian: teksWajib(item.uraian, "Uraian kriteria", 2000),
      wajib: item.wajib,
    };
  });

  return {
    idLamaran: data.idLamaran.toLowerCase(),
    idKorelasi: data.idKorelasi,
    kunciIdempotensi: data.kunciIdempotensi,
    cvText,
    posisi: {
      id: posisi.id.toLowerCase(),
      nama: teksWajib(posisi.nama, "Nama posisi", 120),
      uraian: teksWajib(posisi.uraian, "Uraian posisi", 10_000),
      kriteria,
    },
  };
}
