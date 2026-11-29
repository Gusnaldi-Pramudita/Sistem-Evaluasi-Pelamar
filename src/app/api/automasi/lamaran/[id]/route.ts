import { NextResponse } from "next/server";
import { validasiTokenAutomasi } from "../../../../../autentikasi/token-automasi";

const polaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  permintaan: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!validasiTokenAutomasi(permintaan)) {
    return NextResponse.json({ error: "Token automasi tidak valid." }, { status: 401 });
  }
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Basis data belum dikonfigurasi." }, { status: 503 });
  }
  const { id } = await params;
  if (!polaUuid.test(id)) {
    return NextResponse.json({ error: "Identifier lamaran tidak valid." }, { status: 400 });
  }
  try {
    const repositori = await import("../../../../../repositori/lamaran");
    const lamaran = await repositori.ambilLamaranUntukAutomasi(id.toLowerCase());
    if (!lamaran) return NextResponse.json({ error: "Lamaran tidak ditemukan." }, { status: 404 });
    if (!lamaran.dokumen.length) {
      return NextResponse.json({ error: "Lamaran belum memiliki dokumen CV." }, { status: 409 });
    }
    return NextResponse.json({
      lamaran: {
        id: lamaran.id,
        status: lamaran.status,
        dikirimPada: lamaran.dikirimPada,
        posisi: lamaran.posisi,
        dokumen: lamaran.dokumen.map(({ ukuranByte, ...dokumen }) => ({
          ...dokumen,
          ukuranByte: Number(ukuranByte),
        })),
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Gagal mengambil konteks lamaran untuk automasi.", error);
    return NextResponse.json({ error: "Konteks lamaran tidak dapat dimuat." }, { status: 500 });
  }
}
