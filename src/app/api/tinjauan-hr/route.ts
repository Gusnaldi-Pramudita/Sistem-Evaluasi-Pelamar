import { NextResponse } from "next/server";
import { periksaIzinApi } from "../../../autentikasi/otorisasi-api";
import { validasiPaginasiPelamar } from "../../../validasi/pelamar";
import { validasiMasukanTinjauanHR } from "../../../validasi/tinjauan-hr";

const batasUkuranPermintaanByte = 8 * 1024;

export async function GET(permintaan: Request) {
  const otorisasi = await periksaIzinApi("summary:view");
  if ("respons" in otorisasi) return otorisasi.respons;
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Basis data belum dikonfigurasi." }, { status: 503 });
  }
  let parameter: ReturnType<typeof validasiPaginasiPelamar>;
  try {
    parameter = validasiPaginasiPelamar(new URL(permintaan.url));
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Parameter tinjauan HR tidak valid.",
    }, { status: 400 });
  }
  try {
    const repositori = await import("../../../repositori/tinjauan-hr");
    return NextResponse.json(await repositori.ambilDaftarTinjauanHR(parameter), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Gagal mengambil tinjauan HR.", error);
    return NextResponse.json({ error: "Tinjauan HR tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(permintaan: Request) {
  const otorisasi = await periksaIzinApi("evaluation:submit");
  if ("respons" in otorisasi) return otorisasi.respons;
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Basis data belum dikonfigurasi." }, { status: 503 });
  }
  const panjangKonten = Number(permintaan.headers.get("content-length"));
  if (Number.isFinite(panjangKonten) && panjangKonten > batasUkuranPermintaanByte) {
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 8 KB." }, { status: 413 });
  }
  let teksIsi: string;
  try {
    teksIsi = await permintaan.text();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak dapat dibaca." }, { status: 400 });
  }
  if (new TextEncoder().encode(teksIsi).byteLength > batasUkuranPermintaanByte) {
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 8 KB." }, { status: 413 });
  }
  let isi: unknown;
  try {
    isi = JSON.parse(teksIsi);
  } catch {
    return NextResponse.json({ error: "Isi permintaan bukan JSON yang valid." }, { status: 400 });
  }
  let masukan: ReturnType<typeof validasiMasukanTinjauanHR>;
  try {
    masukan = validasiMasukanTinjauanHR(isi);
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Data tinjauan HR tidak valid.",
    }, { status: 400 });
  }
  try {
    const repositori = await import("../../../repositori/tinjauan-hr");
    const tinjauan = await repositori.buatTinjauanHR(masukan, otorisasi.pengguna.id);
    return NextResponse.json({ tinjauan }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Lamaran tidak ditemukan.") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    console.error("Gagal menyimpan tinjauan HR.", error);
    return NextResponse.json({ error: "Tinjauan HR tidak dapat disimpan." }, { status: 500 });
  }
}
