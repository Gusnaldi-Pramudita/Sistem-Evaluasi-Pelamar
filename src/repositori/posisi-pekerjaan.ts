import { Prisma } from "../generated/prisma/client";
import { klienPrisma } from "../konfigurasi/basis-data";
import type { MasukanPosisiPekerjaan } from "../validasi/posisi-pekerjaan";

export async function ambilPosisiPekerjaanAktif() {
  return klienPrisma.posisiPekerjaan.findMany({
    where: { aktif: true },
    select: { id: true, nama: true, uraian: true },
    orderBy: { nama: "asc" },
    take: 100,
  });
}

export async function buatPosisiPekerjaan(
  masukan: MasukanPosisiPekerjaan,
  idPengguna: string,
) {
  return klienPrisma.$transaction(async (transaksi) => {
    const posisi = await transaksi.posisiPekerjaan.create({
      data: masukan,
      select: { id: true, nama: true, uraian: true, aktif: true, dibuatPada: true },
    });
    await transaksi.logAktivitas.create({
      data: {
        idPengguna,
        tindakan: "posisi_dibuat",
        jenisEntitas: "posisi_pekerjaan",
        idEntitas: posisi.id,
      },
    });
    return posisi;
  });
}

export function apakahNamaPosisiSudahDigunakan(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
