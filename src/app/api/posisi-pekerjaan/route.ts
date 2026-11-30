import { NextResponse } from "next/server";
import { periksaSalahSatuIzinApi } from "../../../autentikasi/otorisasi-api";
import { validasiMasukanPosisiPekerjaan } from "../../../validasi/posisi-pekerjaan";

const batasUkuranPermintaanByte = 12 * 1024;

export async function GET() {
  const otorisasi = await periksaSalahSatuIzinApi(["evaluation:view", "settings:view"]);
  if ("respons" in otorisasi) return otorisasi.respons;
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Basis data belum dikonfigurasi." }, { status: 503 });
  }

  try {
    const repositori = await import("../../../repositori/posisi-pekerjaan");
    const posisi = await repositori.ambilPosisiPekerjaanAktif();
    return NextResponse.json({ posisi });
  } catch (error) {
    console.error("Gagal mengambil posisi pekerjaan.", error);
    return NextResponse.json({ error: "Posisi pekerjaan tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(permintaan: Request) {
  const otorisasi = await periksaSalahSatuIzinApi(["users:manage", "evaluation:submit"]);
  if ("respons" in otorisasi) return otorisasi.respons;
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Basis data belum dikonfigurasi." }, { status: 503 });
  }

  const panjangKonten = Number(permintaan.headers.get("content-length"));
  if (Number.isFinite(panjangKonten) && panjangKonten > batasUkuranPermintaanByte) {
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 12 KB." }, { status: 413 });
  }

  let teksIsi: string;
  try {
    teksIsi = await permintaan.text();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak dapat dibaca." }, { status: 400 });
  }
  if (new TextEncoder().encode(teksIsi).byteLength > batasUkuranPermintaanByte) {
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 12 KB." }, { status: 413 });
  }

  let isi: unknown;
  try {
    isi = JSON.parse(teksIsi);
  } catch {
    return NextResponse.json({ error: "Isi permintaan bukan JSON yang valid." }, { status: 400 });
  }

  let masukan: ReturnType<typeof validasiMasukanPosisiPekerjaan>;
  try {
    masukan = validasiMasukanPosisiPekerjaan(isi);
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Data posisi tidak valid.",
    }, { status: 400 });
  }

  try {
    const repositori = await import("../../../repositori/posisi-pekerjaan");
    const posisi = await repositori.buatPosisiPekerjaan(masukan, otorisasi.pengguna.id);
    return NextResponse.json({ posisi }, { status: 201 });
  } catch (error) {
    if ((await import("../../../repositori/posisi-pekerjaan")).apakahNamaPosisiSudahDigunakan(error)) {
      return NextResponse.json({ error: "Nama posisi tersebut sudah digunakan." }, { status: 409 });
    }
    console.error("Gagal menyimpan posisi pekerjaan.", error);
    return NextResponse.json({ error: "Posisi pekerjaan tidak dapat disimpan." }, { status: 500 });
  }
}
