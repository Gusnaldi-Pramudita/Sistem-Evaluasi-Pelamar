import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { status: "TIDAK_SIAP", basisData: "KONFIGURASI_BELUM_ADA" },
      { status: 503 },
    );
  }

  try {
    const { klienPrisma } = await import("../../../konfigurasi/basis-data");
    await klienPrisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "BERHASIL", basisData: "TERHUBUNG" });
  } catch {
    return NextResponse.json(
      { status: "TIDAK_SIAP", basisData: "TIDAK_TERHUBUNG" },
      { status: 503 },
    );
  }
}
