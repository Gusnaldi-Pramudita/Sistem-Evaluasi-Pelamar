import { NextResponse } from "next/server";
import { periksaIzinApi } from "../../../../autentikasi/otorisasi-api";
import { validasiTokenAutomasi } from "../../../../autentikasi/token-automasi";
import { validasiPaginasiPelamar } from "../../../../validasi/pelamar";
import { validasiPerubahanRiwayatAutomasi } from "../../../../validasi/riwayat-automasi";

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
      error: error instanceof Error ? error.message : "Parameter riwayat automasi tidak valid.",
    }, { status: 400 });
  }
  try {
    const repositori = await import("../../../../repositori/riwayat-automasi");
    return NextResponse.json(await repositori.ambilDaftarRiwayatAutomasi(parameter), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Gagal mengambil riwayat automasi.", error);
    return NextResponse.json({ error: "Riwayat automasi tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(permintaan: Request) {
  if (!validasiTokenAutomasi(permintaan)) {
    return NextResponse.json({ error: "Token automasi tidak valid." }, { status: 401 });
  }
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
  let masukan: ReturnType<typeof validasiPerubahanRiwayatAutomasi>;
  try {
    masukan = validasiPerubahanRiwayatAutomasi(isi);
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Data riwayat automasi tidak valid.",
    }, { status: 400 });
  }
  try {
    const repositori = await import("../../../../repositori/riwayat-automasi");
    const hasil = await repositori.catatPerubahanRiwayatAutomasi(masukan);
    return NextResponse.json(hasil, { status: hasil.duplikat ? 200 : 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Lamaran tidak ditemukan.") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof Error && error.message === "Kunci idempotensi telah dipakai untuk lamaran lain.") {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Gagal mencatat riwayat automasi.", error);
    return NextResponse.json({ error: "Riwayat automasi tidak dapat disimpan." }, { status: 500 });
  }
}
