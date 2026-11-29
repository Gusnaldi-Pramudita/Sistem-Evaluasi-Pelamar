import { Prisma } from "../generated/prisma/client";
import { klienPrisma } from "../konfigurasi/basis-data";
import type { MasukanPelamar } from "../validasi/pelamar";

type ParameterDaftarPelamar = {
  halaman: number;
  batas: number;
  cari: string;
  lewati: number;
};

export async function ambilDaftarPelamar(parameter: ParameterDaftarPelamar) {
  const filter = parameter.cari
    ? {
        OR: [
          { nama: { contains: parameter.cari, mode: "insensitive" as const } },
          { alamatEmail: { contains: parameter.cari, mode: "insensitive" as const } },
          { nomorTelepon: { contains: parameter.cari } },
        ],
      }
    : {};
  const [pelamar, jumlah] = await klienPrisma.$transaction([
    klienPrisma.pelamar.findMany({
      where: filter,
      select: {
        id: true,
        nama: true,
        alamatEmail: true,
        nomorTelepon: true,
        dibuatPada: true,
        lamaran: {
          select: {
            id: true,
            status: true,
            dikirimPada: true,
            posisi: { select: { id: true, nama: true } },
          },
          orderBy: { dikirimPada: "desc" },
          take: 5,
        },
      },
      orderBy: [{ diperbaruiPada: "desc" }, { id: "desc" }],
      skip: parameter.lewati,
      take: parameter.batas,
    }),
    klienPrisma.pelamar.count({ where: filter }),
  ]);
  return { pelamar, jumlah, halaman: parameter.halaman, batas: parameter.batas };
}

export async function buatPelamar(masukan: MasukanPelamar, idPengguna: string) {
  if (masukan.id) {
    const pelamarLama = await klienPrisma.pelamar.findUnique({
      where: { id: masukan.id },
      select: { id: true, nama: true, alamatEmail: true, nomorTelepon: true, dibuatPada: true },
    });
    if (pelamarLama) {
      if (
        pelamarLama.nama !== masukan.nama ||
        pelamarLama.alamatEmail !== masukan.alamatEmail ||
        pelamarLama.nomorTelepon !== masukan.nomorTelepon
      ) {
        throw new Error("Identifier pelamar sudah digunakan untuk data yang berbeda.");
      }
      return { pelamar: pelamarLama, duplikat: true };
    }
  }

  try {
    const pelamar = await klienPrisma.$transaction(async (transaksi) => {
      const dibuat = await transaksi.pelamar.create({
        data: {
          ...(masukan.id ? { id: masukan.id } : {}),
          nama: masukan.nama,
          alamatEmail: masukan.alamatEmail,
          nomorTelepon: masukan.nomorTelepon,
        },
        select: {
          id: true,
          nama: true,
          alamatEmail: true,
          nomorTelepon: true,
          dibuatPada: true,
        },
      });
      await transaksi.logAktivitas.create({
        data: {
          idPengguna,
          tindakan: "pelamar_dibuat",
          jenisEntitas: "pelamar",
          idEntitas: dibuat.id,
        },
      });
      return dibuat;
    });
    return { pelamar, duplikat: false };
  } catch (error) {
    if (masukan.id && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const pelamarLama = await klienPrisma.pelamar.findUnique({
        where: { id: masukan.id },
        select: { id: true, nama: true, alamatEmail: true, nomorTelepon: true, dibuatPada: true },
      });
      if (
        pelamarLama &&
        pelamarLama.nama === masukan.nama &&
        pelamarLama.alamatEmail === masukan.alamatEmail &&
        pelamarLama.nomorTelepon === masukan.nomorTelepon
      ) {
        return { pelamar: pelamarLama, duplikat: true };
      }
    }
    throw error;
  }
}
