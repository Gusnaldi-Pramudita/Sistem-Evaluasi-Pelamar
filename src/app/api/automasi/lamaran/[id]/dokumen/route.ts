import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { validasiTokenAutomasi } from "../../../../../../autentikasi/token-automasi";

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
    const repositori = await import("../../../../../../repositori/dokumen-pelamar");
    const dokumen = await repositori.ambilDokumenPelamarUntukAutomasi(id.toLowerCase());
    if (!dokumen) return NextResponse.json({ error: "Dokumen CV tidak ditemukan." }, { status: 404 });
    const isi = await readFile(dokumen.lokasi);
    const hash = createHash("sha256").update(isi).digest("hex");
    if (isi.byteLength !== Number(dokumen.ukuranByte) || hash !== dokumen.sha256) {
      console.error("Verifikasi dokumen tersimpan tidak cocok dengan metadata basis data.", { idLamaran: id, idDokumen: dokumen.id });
      return NextResponse.json({ error: "Dokumen CV tidak dapat diverifikasi." }, { status: 500 });
    }
    return new Response(isi, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="cv-${dokumen.id}.pdf"`,
        "Content-Length": String(isi.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Gagal mengambil dokumen CV untuk automasi.", error);
    return NextResponse.json({ error: "Dokumen CV tidak dapat diambil." }, { status: 500 });
  }
}
