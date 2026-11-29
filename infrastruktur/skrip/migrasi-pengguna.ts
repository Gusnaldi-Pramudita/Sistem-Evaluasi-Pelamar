import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../../src/generated/prisma/client";
import { izinBawaanPeran, validasiPenggunaLama } from "./validasi-pengguna-lama.mjs";

const urlBasisData = process.env.DATABASE_URL;
if (!urlBasisData) {
  throw new Error("DATABASE_URL wajib diatur untuk menjalankan migrasi pengguna.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: urlBasisData }),
});
const berkasSumber = process.env.BERKAS_PENGGUNA_LAMA ?? ".data/users.json";
const peranDikenal = new Map([
  ["Super Admin", "super_admin"],
  ["HR Evaluator", "evaluator_hr"],
  ["Viewer", "peninjau"],
]);

function buatHashKataSandi(kataSandi: string) {
  const garam = randomBytes(16);
  const hash = scryptSync(kataSandi, garam, 64);
  return `${garam.toString("base64url")}.${hash.toString("base64url")}`;
}

async function bacaPenggunaLama() {
  try {
    const parsed: unknown = JSON.parse(await readFile(berkasSumber, "utf8"));
    return validasiPenggunaLama(parsed);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

async function pastikanPeran(transaksi: Prisma.TransactionClient, nama: string) {
  const kode = peranDikenal.get(nama);
  const izin = izinBawaanPeran.get(nama);
  if (!kode || !izin) {
    throw new Error("Peran pengguna lama tidak dikenal; migrasi dibatalkan.");
  }
  return transaksi.peran.upsert({
    where: { kode },
    create: { kode, nama, izin },
    update: { nama, izin },
  });
}

async function migrasikan() {
  const penggunaLama = await bacaPenggunaLama();
  const namaPeran = [...peranDikenal.keys()];

  const hasil = await prisma.$transaction(async (transaksi) => {
    for (const nama of namaPeran) {
      await pastikanPeran(transaksi, nama);
    }

    let jumlahDiimpor = 0;
    for (const pengguna of penggunaLama ?? []) {
      const penggunaBerdasarkanNama = await transaksi.pengguna.findFirst({
        where: { username: { equals: pengguna.username, mode: "insensitive" } },
        select: { id: true },
      });
      if (penggunaBerdasarkanNama && penggunaBerdasarkanNama.id !== pengguna.id) {
        throw new Error("Username lama bertabrakan dengan record berbeda di basis data; migrasi dibatalkan.");
      }

      const penggunaBerdasarkanId = await transaksi.pengguna.findUnique({
        where: { id: pengguna.id },
        select: { username: true },
      });
      if (penggunaBerdasarkanId) {
        if (penggunaBerdasarkanId.username.toLowerCase() !== pengguna.username.toLowerCase()) {
          throw new Error("Identifier pengguna lama sudah dipakai akun berbeda; migrasi dibatalkan.");
        }
        continue;
      }

      const peran = await pastikanPeran(transaksi, pengguna.namaPeran);
      await transaksi.pengguna.create({
        data: {
          id: pengguna.id,
          nama: pengguna.nama,
          username: pengguna.username.toLowerCase(),
          hashKataSandi: pengguna.hashKataSandi,
          idPeran: peran.id,
          izin: pengguna.izin,
          aktif: pengguna.aktif,
          wajibGantiKataSandi: pengguna.wajibGantiKataSandi,
          versiSesi: pengguna.versiSesi,
          dibuatPada: pengguna.dibuatPada,
        },
      });
      jumlahDiimpor += 1;
    }

    let jumlahAkun = await transaksi.pengguna.count();
    if (jumlahAkun === 0 && !penggunaLama?.length && process.env.INITIAL_ADMIN_USERNAME && process.env.INITIAL_ADMIN_PASSWORD) {
      const username = process.env.INITIAL_ADMIN_USERNAME.trim();
      const kataSandi = process.env.INITIAL_ADMIN_PASSWORD;
      if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username) || kataSandi.length < 16 || kataSandi.length > 128) {
        throw new Error("Kredensial bootstrap awal tidak memenuhi kebijakan; migrasi dibatalkan.");
      }
      const peran = await pastikanPeran(transaksi, "Super Admin");
      const izinAdministrator = izinBawaanPeran.get("Super Admin");
      if (!izinAdministrator) {
        throw new Error("Izin bawaan administrator tidak tersedia; migrasi dibatalkan.");
      }
      await transaksi.pengguna.create({
        data: {
          nama: "Administrator",
          id: randomUUID(),
          username: username.toLowerCase(),
          hashKataSandi: buatHashKataSandi(kataSandi),
          idPeran: peran.id,
          izin: izinAdministrator,
          aktif: true,
          wajibGantiKataSandi: true,
        },
      });
      jumlahDiimpor += 1;
      jumlahAkun = await transaksi.pengguna.count();
    }
    if (jumlahAkun === 0) {
      throw new Error("Belum ada akun administrator; atur kredensial bootstrap awal sebelum menjalankan aplikasi.");
    }

    for (const pengguna of penggunaLama ?? []) {
      const tersimpan = await transaksi.pengguna.findUnique({
        where: { id: pengguna.id },
        select: { id: true },
      });
      if (!tersimpan) {
        throw new Error("Jumlah dan identifier akun setelah migrasi tidak cocok; transaksi dibatalkan.");
      }
    }

    return { jumlahDiimpor, jumlahAkun };
  }, { isolationLevel: "Serializable" });

  console.log(`Migrasi pengguna berhasil diverifikasi: ${hasil.jumlahDiimpor} akun baru; total akun tersimpan ${hasil.jumlahAkun}.`);
  if (!penggunaLama && hasil.jumlahAkun === 0) {
    console.warn("Belum ada akun administrator. Atur kredensial bootstrap awal lalu jalankan migrasi pengguna kembali.");
  }
}

migrasikan()
  .catch((error: unknown) => {
    console.error("Migrasi pengguna gagal; berkas sumber tidak diubah.", error instanceof Error ? error.message : "Kesalahan tidak diketahui.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
