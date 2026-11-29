import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const urlBasisData = process.env.DATABASE_URL;
if (!urlBasisData) {
  throw new Error("DATABASE_URL wajib diatur untuk menjalankan seed.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: urlBasisData }),
});
const peran = [
  {
    kode: "super_admin",
    nama: "Super Admin",
    izin: ["dashboard:view", "evaluation:view", "evaluation:submit", "summary:view", "summary:export", "users:manage", "settings:view", "help:view"],
  },
  {
    kode: "evaluator_hr",
    nama: "HR Evaluator",
    izin: ["dashboard:view", "evaluation:view", "evaluation:submit", "summary:view", "summary:export", "help:view"],
  },
  {
    kode: "peninjau",
    nama: "Viewer",
    izin: ["dashboard:view", "summary:view", "help:view"],
  },
];

try {
  for (const item of peran) {
    await prisma.peran.upsert({
      where: { kode: item.kode },
      create: item,
      update: { nama: item.nama, izin: item.izin },
    });
  }
  console.log(`Seed peran selesai: ${peran.length} peran sistem.`);
} finally {
  await prisma.$disconnect();
}
