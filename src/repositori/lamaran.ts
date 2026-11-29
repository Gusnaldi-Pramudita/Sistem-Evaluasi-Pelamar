import { Prisma } from "../generated/prisma/client";
import { klienPrisma } from "../konfigurasi/basis-data";
import type { MasukanLamaran } from "../validasi/lamaran";

type ParameterDaftarLamaran = {
  halaman: number;
  batas: number;
  cari: string;
  lewati: number;
};

export async function ambilDaftarLamaran(parameter: ParameterDaftarLamaran) {
  const filter = parameter.cari
    ? {
        OR: [
          { pelamar: { nama: { contains: parameter.cari, mode: "insensitive" as const } } },
          { pelamar: { alamatEmail: { contains: parameter.cari, mode: "insensitive" as const } } },
          { posisi: { nama: { contains: parameter.cari, mode: "insensitive" as const } } },
        ],
      }
    : {};
  const [lamaran, jumlah] = await klienPrisma.$transaction([
    klienPrisma.lamaran.findMany({
      where: filter,
      select: {
        id: true,
        status: true,
        dikirimPada: true,
        diperbaruiPada: true,
        pelamar: { select: { id: true, nama: true, alamatEmail: true } },
        posisi: { select: { id: true, nama: true } },
        dokumen: {
          select: { id: true, namaAsli: true, ukuranByte: true, status: true, dibuatPada: true },
          orderBy: { dibuatPada: "desc" },
          take: 1,
        },
        evaluasi: {
          select: {
            id: true,
            status: true,
            ringkasan: true,
            evaluasiLengkap: true,
            buktiKualifikasi: true,
            informasiBelumTersedia: true,
            pertanyaanWawancara: true,
            dibuatPada: true,
          },
          orderBy: { dibuatPada: "desc" },
          take: 1,
        },
        tinjauan: {
          select: { id: true, keputusan: true, catatan: true, ditinjauPada: true },
          orderBy: { ditinjauPada: "desc" },
          take: 1,
        },
      },
      orderBy: [{ dikirimPada: "desc" }, { id: "desc" }],
      skip: parameter.lewati,
      take: parameter.batas,
    }),
    klienPrisma.lamaran.count({ where: filter }),
  ]);
  return {
    lamaran: lamaran.map((item) => ({
      ...item,
      dokumen: item.dokumen.map(({ ukuranByte, ...dokumen }) => ({
        ...dokumen,
        ukuranByte: Number(ukuranByte),
      })),
    })),
    jumlah,
    halaman: parameter.halaman,
    batas: parameter.batas,
  };
}

export async function buatLamaran(masukan: MasukanLamaran, idPengguna: string) {
  const sudahAda = await klienPrisma.lamaran.findUnique({
    where: { kunciIdempotensi: masukan.kunciIdempotensi },
    select: { id: true, idPelamar: true, idPosisi: true, status: true, dikirimPada: true },
  });
  if (sudahAda) {
    if (sudahAda.idPelamar !== masukan.idPelamar || sudahAda.idPosisi !== masukan.idPosisi) {
      throw new Error("Kunci Idempotency-Key sudah digunakan untuk lamaran lain.");
    }
    return { lamaran: sudahAda, duplikat: true };
  }

  try {
    const lamaran = await klienPrisma.$transaction(async (transaksi) => {
      const posisi = await transaksi.posisiPekerjaan.findFirst({
        where: { id: masukan.idPosisi, aktif: true },
        select: { id: true },
      });
      if (!posisi) throw new Error("Posisi pekerjaan tidak ditemukan atau tidak aktif.");

      const hasil = await transaksi.lamaran.create({
        data: {
          idPelamar: masukan.idPelamar,
          idPosisi: masukan.idPosisi,
          kunciIdempotensi: masukan.kunciIdempotensi,
        },
        select: { id: true, idPelamar: true, idPosisi: true, status: true, dikirimPada: true },
      });
      await transaksi.logAktivitas.create({
        data: {
          idPengguna,
          tindakan: "lamaran_dibuat",
          jenisEntitas: "lamaran",
          idEntitas: hasil.id,
        },
      });
      return hasil;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return { lamaran, duplikat: false };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const lamaranLama = await klienPrisma.lamaran.findUnique({
        where: { kunciIdempotensi: masukan.kunciIdempotensi },
        select: { id: true, idPelamar: true, idPosisi: true, status: true, dikirimPada: true },
      });
      if (lamaranLama && lamaranLama.idPelamar === masukan.idPelamar && lamaranLama.idPosisi === masukan.idPosisi) {
        return { lamaran: lamaranLama, duplikat: true };
      }
    }
    throw error;
  }
}

export async function ambilLamaranUntukAutomasi(idLamaran: string) {
  return klienPrisma.lamaran.findUnique({
    where: { id: idLamaran },
    select: {
      id: true,
      status: true,
      dikirimPada: true,
      pelamar: { select: { id: true } },
      posisi: {
        select: {
          id: true,
          nama: true,
          uraian: true,
          kriteria: { select: { nama: true, uraian: true, wajib: true }, orderBy: { nama: "asc" } },
        },
      },
      dokumen: {
        select: { id: true, namaAsli: true, ukuranByte: true, status: true, dibuatPada: true },
        orderBy: { dibuatPada: "desc" },
        take: 1,
      },
    },
  });
}

export function apakahKonflikLamaran(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
