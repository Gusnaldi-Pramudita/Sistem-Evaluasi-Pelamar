import { NextResponse } from "next/server";
import { StatusAutomasi, StatusEvaluasi, StatusLamaran } from "../../../generated/prisma/client";
import { periksaIzinApi } from "../../../autentikasi/otorisasi-api";

export const runtime = "nodejs";

export async function GET() {
  const otorisasi = await periksaIzinApi("dashboard:view");
  if ("respons" in otorisasi) return otorisasi.respons;

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Basis data belum dikonfigurasi." }, { status: 503 });
  }

  try {
    const { klienPrisma } = await import("../../../konfigurasi/basis-data");
    const [
      jumlahPelamar,
      jumlahPosisiAktif,
      jumlahLamaran,
      jumlahEvaluasi,
      evaluasiDiproses,
      menungguTinjauanHr,
      automasiBerhasil,
      automasiGagal,
    ] = await klienPrisma.$transaction([
      klienPrisma.pelamar.count(),
      klienPrisma.posisiPekerjaan.count({ where: { aktif: true } }),
      klienPrisma.lamaran.count(),
      klienPrisma.hasilEvaluasi.count({ where: { status: StatusEvaluasi.BERHASIL } }),
      klienPrisma.lamaran.count({ where: { status: StatusLamaran.SEDANG_DIPROSES } }),
      klienPrisma.lamaran.count({ where: { status: StatusLamaran.MENUNGGU_TINJAUAN_HR } }),
      klienPrisma.riwayatAutomasi.count({ where: { status: StatusAutomasi.BERHASIL } }),
      klienPrisma.riwayatAutomasi.count({ where: { status: StatusAutomasi.GAGAL } }),
    ]);

    return NextResponse.json(
      {
        statistik: {
          jumlahPelamar,
          jumlahPosisiAktif,
          jumlahLamaran,
          jumlahEvaluasi,
          evaluasiDiproses,
          menungguTinjauanHr,
          automasiBerhasil,
          automasiGagal,
        },
        sistem: {
          basisDataTerhubung: true,
          webhookTerkonfigurasi: Boolean(process.env.N8N_WEBHOOK_URL && process.env.N8N_WEBHOOK_TOKEN),
          aiTerkonfigurasi: Boolean(
            process.env.AI_PROVIDER_URL &&
            process.env.AI_PROVIDER_API_KEY &&
            process.env.AI_MODEL,
          ),
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Gagal memuat statistik dashboard.", error);
    return NextResponse.json({ error: "Statistik dashboard tidak dapat dimuat." }, { status: 500 });
  }
}
