import { createHash, randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { StatusDokumen } from "../generated/prisma/client";
import { klienPrisma } from "../konfigurasi/basis-data";

type MasukanDokumen = {
  idLamaran: string;
  idPengguna: string;
  namaAsli: string;
  bytes: Buffer;
};

function direktoriDokumen() {
  return path.resolve(
    /* turbopackIgnore: true */
    process.env.DOCUMENT_STORAGE_PATH || path.join(process.cwd(), ".data", "dokumen-pelamar"),
  );
}

export async function simpanDokumenPelamar(masukan: MasukanDokumen) {
  const hash = createHash("sha256").update(masukan.bytes).digest("hex");
  const direktori = direktoriDokumen();
  await mkdir(direktori, { recursive: true, mode: 0o700 });
  const kunciPenyimpanan = `${randomUUID()}.pdf`;
  const lokasi = path.join(direktori, kunciPenyimpanan);
  await writeFile(lokasi, masukan.bytes, { flag: "wx", mode: 0o600 });

  try {
    const hasil = await klienPrisma.$transaction(async (transaksi) => {
      const lamaran = await transaksi.lamaran.findUnique({
        where: { id: masukan.idLamaran },
        select: { id: true },
      });
      if (!lamaran) throw new Error("Lamaran tidak ditemukan.");
      const duplikat = await transaksi.dokumenPelamar.findFirst({
        where: { idLamaran: lamaran.id, sha256: hash },
        select: {
          id: true,
          idLamaran: true,
          namaAsli: true,
          ukuranByte: true,
          status: true,
          dibuatPada: true,
        },
      });
      if (duplikat) return { dokumen: duplikat, duplikat: true };

      const dokumen = await transaksi.dokumenPelamar.create({
        data: {
          idLamaran: lamaran.id,
          namaAsli: masukan.namaAsli,
          kunciPenyimpanan,
          tipeMedia: "application/pdf",
          ukuranByte: BigInt(masukan.bytes.byteLength),
          sha256: hash,
          status: StatusDokumen.VALID,
        },
        select: {
          id: true,
          idLamaran: true,
          namaAsli: true,
          ukuranByte: true,
          status: true,
          dibuatPada: true,
        },
      });
      await transaksi.logAktivitas.create({
        data: {
          idPengguna: masukan.idPengguna,
          tindakan: "dokumen_pelamar_disimpan",
          jenisEntitas: "dokumen_pelamar",
          idEntitas: dokumen.id,
        },
      });
      return { dokumen, duplikat: false };
    });

    if (hasil.duplikat) {
      try {
        await unlink(lokasi);
      } catch (error) {
        console.error("Gagal membersihkan unggahan duplikat.", error);
      }
      return {
        ...hasil,
        dokumen: { ...hasil.dokumen, ukuranByte: Number(hasil.dokumen.ukuranByte) },
      };
    }
    return {
      ...hasil,
      dokumen: { ...hasil.dokumen, ukuranByte: Number(hasil.dokumen.ukuranByte) },
    };
  } catch (error) {
    try {
      await unlink(lokasi);
    } catch (hapusError) {
      console.error("Gagal membersihkan berkas CV setelah penyimpanan basis data gagal.", hapusError);
    }
    throw error;
  }
}

export async function ambilDokumenPelamarUntukAutomasi(idLamaran: string) {
  const dokumen = await klienPrisma.dokumenPelamar.findFirst({
    where: { idLamaran, status: StatusDokumen.VALID },
    select: { id: true, namaAsli: true, kunciPenyimpanan: true, ukuranByte: true, sha256: true },
    orderBy: { dibuatPada: "desc" },
  });
  if (!dokumen) return null;
  if (!/^[0-9a-f-]{36}\.pdf$/i.test(dokumen.kunciPenyimpanan)) {
    throw new Error("Kunci penyimpanan dokumen tidak valid.");
  }
  return {
    ...dokumen,
    lokasi: path.join(/* turbopackIgnore: true */ direktoriDokumen(), dokumen.kunciPenyimpanan),
  };
}
