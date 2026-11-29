import { NextResponse } from "next/server";
import { periksaIzinApi } from "../../../../../autentikasi/otorisasi-api";
import {
  validasiDokumenCv,
  BATAS_UKURAN_CV_BYTE,
  BATAS_UKURAN_PERMINTAAN_CV_BYTE,
} from "../../../../../validasi/dokumen-pelamar";

const polaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(
  permintaan: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const otorisasi = await periksaIzinApi("evaluation:submit");
  if ("respons" in otorisasi) return otorisasi.respons;
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Basis data belum dikonfigurasi." }, { status: 503 });
  }
  const { id } = await params;
  if (!polaUuid.test(id)) {
    return NextResponse.json({ error: "Identifier lamaran tidak valid." }, { status: 400 });
  }

  const panjangKonten = Number(permintaan.headers.get("content-length"));
  if (Number.isFinite(panjangKonten) && panjangKonten > BATAS_UKURAN_PERMINTAAN_CV_BYTE) {
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas upload 4 MB." }, { status: 413 });
  }
  try {
    const formulir = await permintaan.formData();
    const berkas = formulir.get("cv_file");
    if (!(berkas instanceof File)) {
      return NextResponse.json({ error: "Sertakan satu berkas CV PDF pada field cv_file." }, { status: 400 });
    }
    if (berkas.size > BATAS_UKURAN_CV_BYTE) {
      return NextResponse.json({ error: "CV maksimal berukuran 4 MB." }, { status: 413 });
    }
    const { namaAsli, bytes } = await validasiDokumenCv(berkas);
    const repositori = await import("../../../../../repositori/dokumen-pelamar");
    const hasil = await repositori.simpanDokumenPelamar({
      idLamaran: id.toLowerCase(),
      idPengguna: otorisasi.pengguna.id,
      namaAsli,
      bytes,
    });
    return NextResponse.json(hasil, { status: hasil.duplikat ? 200 : 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Lamaran tidak ditemukan.") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof Error && /^(Nama berkas|Tipe media|CV tidak boleh|Isi berkas)/.test(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Gagal menyimpan dokumen pelamar.", error);
    return NextResponse.json({ error: "Dokumen pelamar tidak dapat disimpan." }, { status: 500 });
  }
}
