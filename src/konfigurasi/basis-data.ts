import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const globalForPrisma = globalThis as typeof globalThis & {
  klienPrisma?: PrismaClient;
};

function buatKlienPrisma() {
  const urlBasisData = process.env.DATABASE_URL;
  if (!urlBasisData) {
    throw new Error("DATABASE_URL wajib diatur untuk menggunakan PostgreSQL.");
  }
  const adapter = new PrismaPg({ connectionString: urlBasisData });
  return new PrismaClient({ adapter });
}

export const klienPrisma = globalForPrisma.klienPrisma ?? buatKlienPrisma();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.klienPrisma = klienPrisma;
}
