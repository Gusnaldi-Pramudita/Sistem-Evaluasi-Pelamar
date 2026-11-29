import { KeputusanTinjauan, Prisma, StatusLamaran } from "../generated/prisma/client";
import { klienPrisma } from "../konfigurasi/basis-data";
import { validasiMasukanTinjauanHR } from "../validasi/tinjauan-hr";

type MasukanTinjauan = ReturnType<typeof validasiMasukanTinjauanHR>;
type ParameterDaftar = { halaman: number; batas: number; cari: string; lewati: number };

export async function ambilDaftarTinjauanHR(parameter: ParameterDaftar) {
  const filter = parameter.cari
    ? {
        OR: [
          { lamaran: { pelamar: { nama: { contains: parameter.cari, mode: "insensitive" as const } } } },
          { lamaran: { posisi: { nama: { contains: parameter.cari, mode: "insensitive" as const } } } },
        ],
      }
    : {};
  const [tinjauan, jumlah] = await klienPrisma.$transaction([
    klienPrisma.tinjauanHR.findMany({
      where: filter,
      select: {
        id: true,
        keputusan: true,
        catatan: true,
        ditinjauPada: true,
        peninjau: { select: { id: true, nama: true } },
        lamaran: {
          select: {
            id: true,
            status: true,
            pelamar: { select: { id: true, nama: true } },
            posisi: { select: { id: true, nama: true } },
          },
        },
      },
      orderBy: [{ ditinjauPada: "desc" }, { id: "desc" }],
      skip: parameter.lewati,
      take: parameter.batas,
    }),
    klienPrisma.tinjauanHR.count({ where: filter }),
  ]);
  return { tinjauan, jumlah, halaman: parameter.halaman, batas: parameter.batas };
}

export async function ambilTinjauanTerakhirUntukNotifikasi(idLamaran: string) {
  return klienPrisma.tinjauanHR.findFirst({
    where: { idLamaran },
    select: { idLamaran: true, keputusan: true, ditinjauPada: true },
    orderBy: [{ ditinjauPada: "desc" }, { id: "desc" }],
  });
}

export async function buatTinjauanHR(masukan: MasukanTinjauan, idPeninjau: string) {
  return klienPrisma.$transaction(async (transaksi) => {
    const lamaran = await transaksi.lamaran.findUnique({
      where: { id: masukan.idLamaran },
      select: { id: true },
    });
    if (!lamaran) throw new Error("Lamaran tidak ditemukan.");
    const keputusan: KeputusanTinjauan = masukan.keputusan;
    const tinjauan = await transaksi.tinjauanHR.create({
      data: {
        idLamaran: lamaran.id,
        idPeninjau,
        keputusan,
        catatan: masukan.catatan,
      },
      select: { id: true, idLamaran: true, idPeninjau: true, keputusan: true, catatan: true, ditinjauPada: true },
    });
    const statusLamaran = keputusan === "DITERIMA"
      ? StatusLamaran.DITERIMA
      : keputusan === "DITOLAK"
        ? StatusLamaran.DITOLAK
        : StatusLamaran.MENUNGGU_TINJAUAN_HR;
    await transaksi.lamaran.update({ where: { id: lamaran.id }, data: { status: statusLamaran } });
    await transaksi.logAktivitas.create({
      data: {
        idPengguna: idPeninjau,
        tindakan: "tinjauan_hr_dicatat",
        jenisEntitas: "lamaran",
        idEntitas: lamaran.id,
        metadata: { keputusan },
      },
    });
    return tinjauan;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
