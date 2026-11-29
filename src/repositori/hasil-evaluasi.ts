import { Prisma, StatusLamaran, StatusEvaluasi, StatusAutomasi } from "../generated/prisma/client";
import { klienPrisma } from "../konfigurasi/basis-data";
import { validasiMasukanPenyimpananEvaluasi } from "../validasi/penyimpanan-evaluasi";

type MasukanHasil = ReturnType<typeof validasiMasukanPenyimpananEvaluasi>;
type ParameterDaftar = { halaman: number; batas: number; cari: string; lewati: number };

export async function ambilDaftarHasilEvaluasi(parameter: ParameterDaftar) {
  const filter = parameter.cari
    ? {
        OR: [
          { lamaran: { pelamar: { nama: { contains: parameter.cari, mode: "insensitive" as const } } } },
          { lamaran: { posisi: { nama: { contains: parameter.cari, mode: "insensitive" as const } } } },
        ],
      }
    : {};
  const [hasil, jumlah] = await klienPrisma.$transaction([
    klienPrisma.hasilEvaluasi.findMany({
      where: filter,
      select: {
        id: true,
        status: true,
        ringkasan: true,
        evaluasiLengkap: true,
        buktiKualifikasi: true,
        informasiBelumTersedia: true,
        pertanyaanWawancara: true,
        penyediaModel: true,
        namaModel: true,
        idKorelasi: true,
        dibuatPada: true,
        lamaran: {
          select: {
            id: true,
            status: true,
            pelamar: { select: { id: true, nama: true, alamatEmail: true } },
            posisi: { select: { id: true, nama: true } },
          },
        },
      },
      orderBy: [{ dibuatPada: "desc" }, { id: "desc" }],
      skip: parameter.lewati,
      take: parameter.batas,
    }),
    klienPrisma.hasilEvaluasi.count({ where: filter }),
  ]);
  return { hasil, jumlah, halaman: parameter.halaman, batas: parameter.batas };
}

export async function simpanHasilEvaluasi(masukan: MasukanHasil) {
  const sudahAda = await klienPrisma.hasilEvaluasi.findUnique({
    where: { kunciIdempotensi: masukan.kunciIdempotensi },
    select: { id: true, idLamaran: true, status: true, dibuatPada: true },
  });
  if (sudahAda) {
    if (sudahAda.idLamaran !== masukan.idLamaran) {
      throw new Error("Kunci idempotensi telah dipakai untuk lamaran lain.");
    }
    return { hasil: sudahAda, duplikat: true };
  }

  try {
    const hasil = await klienPrisma.$transaction(async (transaksi) => {
      const lamaran = await transaksi.lamaran.findUnique({
        where: { id: masukan.idLamaran },
        select: { id: true, idPelamar: true, status: true },
      });
      if (!lamaran) throw new Error("Lamaran tidak ditemukan.");
      const dibuatPada = new Date();
      const dataBukti: Prisma.InputJsonObject = {
        kelebihan: masukan.hasil.kelebihan,
        aspekUntukDiverifikasi: masukan.hasil.kekurangan,
      };
      const evaluasi = await transaksi.hasilEvaluasi.create({
        data: {
          idLamaran: lamaran.id,
          kunciIdempotensi: masukan.kunciIdempotensi,
          status: StatusEvaluasi.BERHASIL,
          ringkasan: masukan.hasil.ringkasan_ai,
          evaluasiLengkap: masukan.hasil.evaluasi_lengkap,
          buktiKualifikasi: dataBukti,
          informasiBelumTersedia: masukan.hasil.informasi_belum_tersedia,
          pertanyaanWawancara: masukan.hasil.pertanyaan_wawancara,
          penyediaModel: masukan.penyediaModel,
          namaModel: masukan.namaModel,
          idKorelasi: masukan.idKorelasi,
        },
        select: { id: true, idLamaran: true, status: true, dibuatPada: true },
      });
      if (masukan.hasil.nama) {
        await transaksi.pelamar.updateMany({
          where: { id: lamaran.idPelamar, nama: null },
          data: { nama: masukan.hasil.nama.slice(0, 160) },
        });
      }
      const tinjauanTerakhir = await transaksi.tinjauanHR.findFirst({
        where: { idLamaran: lamaran.id },
        orderBy: { ditinjauPada: "desc" },
        select: { keputusan: true },
      });
      if (!tinjauanTerakhir || tinjauanTerakhir.keputusan === "DITINJAU_ULANG") {
        await transaksi.lamaran.update({
          where: { id: lamaran.id },
          data: { status: StatusLamaran.MENUNGGU_TINJAUAN_HR },
        });
      }
      await transaksi.riwayatAutomasi.upsert({
        where: { kunciIdempotensi: masukan.kunciIdempotensi },
        create: {
          idLamaran: lamaran.id,
          namaAlurKerja: "Penerimaan Lamaran",
          idKorelasi: masukan.idKorelasi,
          idEksekusiN8n: masukan.idEksekusiN8n,
          kunciIdempotensi: masukan.kunciIdempotensi,
          status: StatusAutomasi.BERHASIL,
          jumlahPercobaan: 1,
          dimulaiPada: dibuatPada,
          selesaiPada: dibuatPada,
        },
        update: {
          status: StatusAutomasi.BERHASIL,
          ringkasanKesalahan: null,
          selesaiPada: dibuatPada,
          idEksekusiN8n: masukan.idEksekusiN8n,
        },
      });
      await transaksi.logAktivitas.create({
        data: {
          tindakan: "hasil_evaluasi_disimpan",
          jenisEntitas: "hasil_evaluasi",
          idEntitas: evaluasi.id,
          idKorelasi: masukan.idKorelasi,
          metadata: { idLamaran: lamaran.id, sumber: "otomasi" },
        },
      });
      return evaluasi;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return { hasil, duplikat: false };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const hasilLama = await klienPrisma.hasilEvaluasi.findUnique({
        where: { kunciIdempotensi: masukan.kunciIdempotensi },
        select: { id: true, idLamaran: true, status: true, dibuatPada: true },
      });
      if (hasilLama && hasilLama.idLamaran === masukan.idLamaran) {
        return { hasil: hasilLama, duplikat: true };
      }
    }
    throw error;
  }
}
