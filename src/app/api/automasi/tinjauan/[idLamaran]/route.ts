import { NextResponse } from "next/server";
import { validasiTokenAutomasi } from "../../../../../autentikasi/token-automasi";

const polaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  permintaan: Request,
  { params }: { params: Promise<{ idLamaran: string }> },
) {
  if (!validasiTokenAutomasi(permintaan)) {
    return NextResponse.json({ error: "Token automasi tidak valid." }, { status: 401 });
  }
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Basis data belum dikonfigurasi." }, { status: 503 });
  }
  const { idLamaran } = await params;
  if (!polaUuid.test(idLamaran)) {
    return NextResponse.json({ error: "Identifier lamaran tidak valid." }, { status: 400 });
  }
  try {
    const repositori = await import("../../../../../repositori/tinjauan-hr");
    const tinjauan = await repositori.ambilTinjauanTerakhirUntukNotifikasi(idLamaran.toLowerCase());
    if (!tinjauan) {
      return NextResponse.json({ error: "Belum ada tinjauan HR yang tersimpan." }, { status: 404 });
    }
    return NextResponse.json({ tinjauan }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Gagal memverifikasi tinjauan HR untuk notifikasi.", error);
    return NextResponse.json({ error: "Tinjauan HR tidak dapat diverifikasi." }, { status: 500 });
  }
}
