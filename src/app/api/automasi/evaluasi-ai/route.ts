import { NextResponse } from "next/server";
import { StatusAutomasi } from "../../../../generated/prisma/client";
import { validasiTokenAutomasi } from "../../../../autentikasi/token-automasi";
import { KesalahanLayananAI, analisisKualifikasi } from "../../../../kecerdasan-buatan/analisis-kualifikasi";
import { validasiHasilEvaluasi } from "../../../../validasi/hasil-evaluasi";
import { validasiPermintaanAnalisisAI } from "../../../../validasi/permintaan-analisis-ai";

const batasUkuranPermintaanByte = 256 * 1024;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function daftarTeks(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function hasilYangSudahTersimpan(data: {
  ringkasan: string | null;
  evaluasiLengkap: string | null;
  buktiKualifikasi: unknown;
  informasiBelumTersedia: unknown;
  pertanyaanWawancara: unknown;
}) {
  const bukti = isObject(data.buktiKualifikasi) ? data.buktiKualifikasi : {};
  return validasiHasilEvaluasi({
    ringkasan_ai: data.ringkasan,
    kelebihan: daftarTeks(bukti.kelebihan),
    kekurangan: daftarTeks(bukti.aspekUntukDiverifikasi),
    evaluasi_lengkap: data.evaluasiLengkap ?? data.ringkasan,
    informasi_belum_tersedia: daftarTeks(data.informasiBelumTersedia),
    pertanyaan_wawancara: daftarTeks(data.pertanyaanWawancara),
  });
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
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 256 KB." }, { status: 413 });
  }
  let teksIsi: string;
  try {
    teksIsi = await permintaan.text();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak dapat dibaca." }, { status: 400 });
  }
  if (new TextEncoder().encode(teksIsi).byteLength > batasUkuranPermintaanByte) {
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 256 KB." }, { status: 413 });
  }
  let isi: unknown;
  try {
    isi = JSON.parse(teksIsi);
  } catch {
    return NextResponse.json({ error: "Isi permintaan bukan JSON yang valid." }, { status: 400 });
  }
  let masukan: ReturnType<typeof validasiPermintaanAnalisisAI>;
  try {
    masukan = validasiPermintaanAnalisisAI(isi);
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Permintaan analisis AI tidak valid.",
    }, { status: 400 });
  }

  try {
    const { klienPrisma } = await import("../../../../konfigurasi/basis-data");
    const [riwayat, hasilLama] = await Promise.all([
      klienPrisma.riwayatAutomasi.findUnique({
        where: { kunciIdempotensi: masukan.kunciIdempotensi },
        select: { idLamaran: true, status: true },
      }),
      klienPrisma.hasilEvaluasi.findUnique({
        where: { kunciIdempotensi: masukan.kunciIdempotensi },
        select: {
          idLamaran: true,
          status: true,
          ringkasan: true,
          evaluasiLengkap: true,
          buktiKualifikasi: true,
          informasiBelumTersedia: true,
          pertanyaanWawancara: true,
          penyediaModel: true,
          namaModel: true,
        },
      }),
    ]);
    if (hasilLama) {
      if (hasilLama.idLamaran !== masukan.idLamaran) {
        return NextResponse.json({ error: "Kunci idempotensi telah dipakai untuk lamaran lain." }, { status: 409 });
      }
      if (hasilLama.status !== "BERHASIL") {
        return NextResponse.json({ error: "Hasil evaluasi sebelumnya belum selesai." }, { status: 409 });
      }
      return NextResponse.json({
        hasil: hasilYangSudahTersimpan(hasilLama),
        penyediaModel: hasilLama.penyediaModel,
        namaModel: hasilLama.namaModel,
        duplikat: true,
      }, { headers: { "Cache-Control": "private, no-store" } });
    }
    if (!riwayat || riwayat.idLamaran !== masukan.idLamaran) {
      return NextResponse.json({ error: "Riwayat automasi tidak ditemukan untuk lamaran ini." }, { status: 404 });
    }
    if (riwayat.status !== StatusAutomasi.SEDANG_BERJALAN && riwayat.status !== StatusAutomasi.PERCOBAAN_ULANG) {
      return NextResponse.json({ error: "Status automasi tidak mengizinkan analisis AI." }, { status: 409 });
    }

    const hasil = await analisisKualifikasi(masukan);
    return NextResponse.json({ ...hasil, duplikat: false }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof KesalahanLayananAI) {
      console.error("Layanan AI tidak dapat menyelesaikan analisis.", {
        idKorelasi: masukan.idKorelasi,
        kategori: error.kategori,
      });
      const status =
        error.kategori === "KONFIGURASI" ? 503
          : error.kategori === "TIMEOUT" ? 504
            : error.kategori === "BATAS_LAJU" ? 429
              : 502;
      return NextResponse.json({ error: error.message }, { status });
    }
    console.error("Gagal memproses analisis AI.", { idKorelasi: masukan.idKorelasi, error });
    return NextResponse.json({ error: "Analisis AI tidak dapat diproses." }, { status: 500 });
  }
}
