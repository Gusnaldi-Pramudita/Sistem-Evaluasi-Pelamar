import { NextResponse } from "next/server";
import { periksaIzinApi } from "../../../../autentikasi/otorisasi-api";
import { validasiTokenAutomasi } from "../../../../autentikasi/token-automasi";
import { validasiPaginasiPelamar } from "../../../../validasi/pelamar";
import { validasiMasukanPenyimpananEvaluasi } from "../../../../validasi/penyimpanan-evaluasi";

const batasUkuranPermintaanByte = 64 * 1024;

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
      error: error instanceof Error ? error.message : "Parameter hasil evaluasi tidak valid.",
    }, { status: 400 });
  }
  try {
    const repositori = await import("../../../../repositori/hasil-evaluasi");
    return NextResponse.json(await repositori.ambilDaftarHasilEvaluasi(parameter), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Gagal mengambil hasil evaluasi.", error);
    return NextResponse.json({ error: "Hasil evaluasi tidak dapat dimuat." }, { status: 500 });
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
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 64 KB." }, { status: 413 });
  }
  let teksIsi: string;
  try {
    teksIsi = await permintaan.text();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak dapat dibaca." }, { status: 400 });
  }
  if (new TextEncoder().encode(teksIsi).byteLength > batasUkuranPermintaanByte) {
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 64 KB." }, { status: 413 });
  }
  let masukanTidakTepercaya: unknown;
  try {
    masukanTidakTepercaya = JSON.parse(teksIsi);
  } catch {
    return NextResponse.json({ error: "Isi permintaan bukan JSON yang valid." }, { status: 400 });
  }
  let masukan: ReturnType<typeof validasiMasukanPenyimpananEvaluasi>;
  try {
    masukan = validasiMasukanPenyimpananEvaluasi(masukanTidakTepercaya);
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Hasil evaluasi tidak valid.",
    }, { status: 400 });
  }
  try {
    const repositori = await import("../../../../repositori/hasil-evaluasi");
    const hasil = await repositori.simpanHasilEvaluasi(masukan);
    return NextResponse.json(hasil, { status: hasil.duplikat ? 200 : 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Lamaran tidak ditemukan.") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof Error && error.message === "Kunci idempotensi telah dipakai untuk lamaran lain.") {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Gagal menyimpan hasil evaluasi.", error);
    return NextResponse.json({ error: "Hasil evaluasi tidak dapat disimpan." }, { status: 500 });
  }
}
