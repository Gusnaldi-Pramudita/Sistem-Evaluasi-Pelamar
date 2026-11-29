import { randomUUID } from "node:crypto";
import { Prisma, StatusAutomasi, StatusDokumen, StatusLamaran } from "../generated/prisma/client";
import { klienPrisma } from "../konfigurasi/basis-data";
import { validasiPerubahanRiwayatAutomasi, validasiMasukanPercobaanUlang } from "../validasi/riwayat-automasi";

type PerubahanRiwayat = Omit<
  ReturnType<typeof validasiPerubahanRiwayatAutomasi>,
  "idEksekusiN8n" | "namaAlurKerja"
> & {
  idEksekusiN8n?: string | null;
  namaAlurKerja?: string | null;
};
type MasukanPercobaanUlang = ReturnType<typeof validasiMasukanPercobaanUlang>;
type ParameterDaftar = { halaman: number; batas: number; cari: string; lewati: number };

type MasukanMulaiEvaluasi = {
  idLamaran: string;
  idKorelasi: string;
  kunciIdempotensi: string;
  idPengguna: string;
};

const maksimalPercobaanAutomasi = 3;

export async function ambilDaftarRiwayatAutomasi(parameter: ParameterDaftar) {
  const filter = parameter.cari ? {
    OR: [
      { namaAlurKerja: { contains: parameter.cari, mode: "insensitive" as const } },
      { idKorelasi: { contains: parameter.cari } },
    ],
  } : {};
  const [riwayat, jumlah, statusRiwayat, jumlahPercobaanUlang] = await klienPrisma.$transaction([
    klienPrisma.riwayatAutomasi.findMany({
      where: filter,
      select: {
        id: true,
        idLamaran: true,
        namaAlurKerja: true,
        idKorelasi: true,
        idEksekusiN8n: true,
        kunciIdempotensi: true,
        status: true,
        jumlahPercobaan: true,
        ringkasanKesalahan: true,
        dimulaiPada: true,
        selesaiPada: true,
        dibuatPada: true,
      },
      orderBy: [{ dibuatPada: "desc" }, { id: "desc" }],
      skip: parameter.lewati,
      take: parameter.batas,
    }),
    klienPrisma.riwayatAutomasi.count({ where: filter }),
    klienPrisma.riwayatAutomasi.groupBy({
      by: ["status"],
      where: filter,
      orderBy: { status: "asc" },
      _count: { status: true },
    }),
    klienPrisma.riwayatAutomasi.count({
      where: { ...filter, jumlahPercobaan: { gt: 1 } },
    }),
  ]);
  const jumlahPerStatus = new Map(statusRiwayat.map((item) => [
    item.status,
    typeof item._count === "object" && item._count !== null ? item._count.status ?? 0 : 0,
  ]));
  return {
    riwayat: riwayat.map((item) => ({
      ...item,
      durasiMilidetik: item.dimulaiPada && item.selesaiPada
        ? Math.max(0, item.selesaiPada.getTime() - item.dimulaiPada.getTime())
        : null,
    })),
    jumlah,
    statistik: {
      total: jumlah,
      menunggu: jumlahPerStatus.get(StatusAutomasi.MENUNGGU) ?? 0,
      berjalan:
        (jumlahPerStatus.get(StatusAutomasi.SEDANG_BERJALAN) ?? 0) +
        (jumlahPerStatus.get(StatusAutomasi.PERCOBAAN_ULANG) ?? 0),
      berhasil: jumlahPerStatus.get(StatusAutomasi.BERHASIL) ?? 0,
      gagal: jumlahPerStatus.get(StatusAutomasi.GAGAL) ?? 0,
      percobaanUlang: jumlahPercobaanUlang,
    },
    halaman: parameter.halaman,
    batas: parameter.batas,
  };
}

export async function catatPerubahanRiwayatAutomasi(masukan: PerubahanRiwayat) {
  if (!masukan.idLamaran) {
    try {
      return await klienPrisma.$transaction(async (transaksi) => {
        const riwayatLama = await transaksi.riwayatAutomasi.findUnique({
          where: { kunciIdempotensi: masukan.kunciIdempotensi },
          select: { id: true, idLamaran: true, status: true },
        });
        if (riwayatLama) return { riwayat: riwayatLama, duplikat: true };
        const waktuSekarang = new Date();
        const riwayat = await transaksi.riwayatAutomasi.create({
          data: {
            namaAlurKerja: masukan.namaAlurKerja ?? "Penanganan Kesalahan Automasi",
            idKorelasi: masukan.idKorelasi,
            idEksekusiN8n: masukan.idEksekusiN8n,
            kunciIdempotensi: masukan.kunciIdempotensi,
            status: StatusAutomasi.GAGAL,
            jumlahPercobaan: 1,
            ringkasanKesalahan: masukan.kodeKesalahan,
            dimulaiPada: waktuSekarang,
            selesaiPada: waktuSekarang,
          },
          select: { id: true, idLamaran: true, status: true, jumlahPercobaan: true, idKorelasi: true },
        });
        await transaksi.logAktivitas.create({
          data: {
            tindakan: "automasi_gagal",
            jenisEntitas: "workflow",
            idEntitas: masukan.idEksekusiN8n,
            idKorelasi: masukan.idKorelasi,
            metadata: { namaAlurKerja: masukan.namaAlurKerja, kodeKesalahan: masukan.kodeKesalahan },
          },
        });
        return { riwayat, duplikat: false };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const riwayat = await klienPrisma.riwayatAutomasi.findUnique({
          where: { kunciIdempotensi: masukan.kunciIdempotensi },
          select: { id: true, idLamaran: true, status: true, jumlahPercobaan: true, idKorelasi: true },
        });
        if (riwayat) return { riwayat, duplikat: true };
      }
      throw error;
    }
  }
  const idLamaran = masukan.idLamaran;
  return klienPrisma.$transaction(async (transaksi) => {
    const lamaran = await transaksi.lamaran.findUnique({
      where: { id: idLamaran },
      select: { id: true, status: true },
    });
    if (!lamaran) throw new Error("Lamaran tidak ditemukan.");
    const riwayatLama = await transaksi.riwayatAutomasi.findUnique({
      where: { kunciIdempotensi: masukan.kunciIdempotensi },
      select: { id: true, idLamaran: true, status: true },
    });
    if (riwayatLama && riwayatLama.idLamaran !== lamaran.id) {
      throw new Error("Kunci idempotensi telah dipakai untuk lamaran lain.");
    }
    if (riwayatLama?.status === StatusAutomasi.BERHASIL) {
      return { riwayat: riwayatLama, duplikat: true };
    }
    if (
      (masukan.status === "SEDANG_BERJALAN" &&
        (riwayatLama?.status === StatusAutomasi.SEDANG_BERJALAN ||
          riwayatLama?.status === StatusAutomasi.PERCOBAAN_ULANG)) ||
      (masukan.status === "GAGAL" && riwayatLama?.status === StatusAutomasi.GAGAL)
    ) {
      return { riwayat: riwayatLama, duplikat: true };
    }
    const waktuSekarang = new Date();
    const riwayat = riwayatLama
      ? await transaksi.riwayatAutomasi.update({
          where: { id: riwayatLama.id },
          data: masukan.status === "SEDANG_BERJALAN"
            ? {
                status: StatusAutomasi.SEDANG_BERJALAN,
                jumlahPercobaan: { increment: 1 },
                ringkasanKesalahan: null,
                dimulaiPada: waktuSekarang,
                selesaiPada: null,
                idKorelasi: masukan.idKorelasi,
                idEksekusiN8n: masukan.idEksekusiN8n,
              }
            : {
                status: StatusAutomasi.GAGAL,
                ringkasanKesalahan: masukan.kodeKesalahan,
                selesaiPada: waktuSekarang,
                idEksekusiN8n: masukan.idEksekusiN8n,
              },
          select: { id: true, idLamaran: true, status: true, jumlahPercobaan: true, idKorelasi: true },
        })
      : await transaksi.riwayatAutomasi.create({
          data: {
            idLamaran: lamaran.id,
            namaAlurKerja: masukan.namaAlurKerja ?? "Penerimaan Lamaran",
            idKorelasi: masukan.idKorelasi,
            idEksekusiN8n: masukan.idEksekusiN8n,
            kunciIdempotensi: masukan.kunciIdempotensi,
            status: masukan.status === "SEDANG_BERJALAN" ? StatusAutomasi.SEDANG_BERJALAN : StatusAutomasi.GAGAL,
            jumlahPercobaan: 1,
            ringkasanKesalahan: masukan.kodeKesalahan,
            dimulaiPada: waktuSekarang,
            selesaiPada: masukan.status === "GAGAL" ? waktuSekarang : null,
          },
          select: { id: true, idLamaran: true, status: true, jumlahPercobaan: true, idKorelasi: true },
        });
    await transaksi.logAktivitas.create({
      data: {
        tindakan: masukan.status === "SEDANG_BERJALAN" ? "automasi_dimulai" : "automasi_gagal",
        jenisEntitas: "lamaran",
        idEntitas: lamaran.id,
        idKorelasi: masukan.idKorelasi,
        metadata: { status: masukan.status, kodeKesalahan: masukan.kodeKesalahan },
      },
    });
    if (masukan.status === "GAGAL" && lamaran.status === StatusLamaran.SEDANG_DIPROSES) {
      await transaksi.lamaran.update({
        where: { id: lamaran.id },
        data: { status: StatusLamaran.MENUNGGU },
      });
    }
    return { riwayat, duplikat: false };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function mulaiEvaluasiLamaran(masukan: MasukanMulaiEvaluasi) {
  try {
    return await klienPrisma.$transaction(async (transaksi) => {
      const lamaran = await transaksi.lamaran.findUnique({
        where: { id: masukan.idLamaran },
        select: { id: true, status: true },
      });
      if (!lamaran) throw new Error("Lamaran tidak ditemukan.");
      if (lamaran.status === StatusLamaran.DITERIMA || lamaran.status === StatusLamaran.DITOLAK) {
        throw new Error("Lamaran yang sudah diputuskan HR tidak dapat dievaluasi ulang.");
      }
      const dokumen = await transaksi.dokumenPelamar.findFirst({
        where: { idLamaran: lamaran.id, status: StatusDokumen.VALID },
        select: { id: true },
      });
      if (!dokumen) throw new Error("Lamaran belum memiliki dokumen CV yang valid.");

      const riwayatLama = await transaksi.riwayatAutomasi.findUnique({
        where: { kunciIdempotensi: masukan.kunciIdempotensi },
        select: { id: true, idLamaran: true, status: true, jumlahPercobaan: true, idKorelasi: true },
      });
      if (riwayatLama) {
        if (riwayatLama.idLamaran !== lamaran.id) {
          throw new Error("Kunci idempotensi telah dipakai untuk lamaran lain.");
        }
        return { riwayat: riwayatLama, duplikat: true };
      }

      const waktuSekarang = new Date();
      const riwayat = await transaksi.riwayatAutomasi.create({
        data: {
          idLamaran: lamaran.id,
          namaAlurKerja: "Penerimaan dan Evaluasi Lamaran",
          idKorelasi: masukan.idKorelasi,
          kunciIdempotensi: masukan.kunciIdempotensi,
          status: StatusAutomasi.SEDANG_BERJALAN,
          jumlahPercobaan: 1,
          dimulaiPada: waktuSekarang,
        },
        select: { id: true, idLamaran: true, status: true, jumlahPercobaan: true, idKorelasi: true },
      });
      await transaksi.lamaran.update({
        where: { id: lamaran.id },
        data: { status: StatusLamaran.SEDANG_DIPROSES },
      });
      await transaksi.logAktivitas.create({
        data: {
          idPengguna: masukan.idPengguna,
          tindakan: "evaluasi_lamaran_dimulai",
          jenisEntitas: "lamaran",
          idEntitas: lamaran.id,
          idKorelasi: masukan.idKorelasi,
        },
      });
      return { riwayat, duplikat: false };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const riwayatLama = await klienPrisma.riwayatAutomasi.findUnique({
        where: { kunciIdempotensi: masukan.kunciIdempotensi },
        select: { id: true, idLamaran: true, status: true, jumlahPercobaan: true, idKorelasi: true },
      });
      if (riwayatLama?.idLamaran === masukan.idLamaran) {
        return { riwayat: riwayatLama, duplikat: true };
      }
    }
    throw error;
  }
}

export async function siapkanPercobaanUlang(masukan: MasukanPercobaanUlang) {
  return klienPrisma.$transaction(async (transaksi) => {
    const riwayat = await transaksi.riwayatAutomasi.findUnique({
      where: { kunciIdempotensi: masukan.kunciIdempotensi },
      select: { id: true, idLamaran: true, status: true, jumlahPercobaan: true, idKorelasi: true },
    });
    if (!riwayat || riwayat.idLamaran !== masukan.idLamaran) {
      throw new Error("Riwayat automasi tidak ditemukan.");
    }
    if (riwayat.status !== StatusAutomasi.GAGAL) {
      throw new Error("Hanya automasi berstatus GAGAL yang dapat dicoba ulang.");
    }
    if (riwayat.jumlahPercobaan >= maksimalPercobaanAutomasi) {
      throw new Error(`Automasi telah mencapai batas ${maksimalPercobaanAutomasi} percobaan.`);
    }
    const diperbarui = await transaksi.riwayatAutomasi.update({
      where: { id: riwayat.id },
      data: {
        status: StatusAutomasi.PERCOBAAN_ULANG,
        jumlahPercobaan: { increment: 1 },
        ringkasanKesalahan: null,
        dimulaiPada: new Date(),
        selesaiPada: null,
        idKorelasi: randomUUID(),
      },
      select: { idLamaran: true, status: true, jumlahPercobaan: true, idKorelasi: true, kunciIdempotensi: true },
    });
    await transaksi.logAktivitas.create({
      data: {
        tindakan: "automasi_dicoba_ulang",
        jenisEntitas: "lamaran",
        idEntitas: masukan.idLamaran,
        idKorelasi: diperbarui.idKorelasi,
        metadata: { jumlahPercobaan: diperbarui.jumlahPercobaan },
      },
    });
    return diperbarui;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
