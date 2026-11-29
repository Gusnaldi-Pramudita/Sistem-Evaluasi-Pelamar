import { defineConfig } from "prisma/config";

const urlMigrasi = process.env.MIGRATOR_DATABASE_URL
  ?? process.env.DATABASE_URL
  ?? "postgresql://localhost:5432/evaluasi_pelamar";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: urlMigrasi,
  },
});
