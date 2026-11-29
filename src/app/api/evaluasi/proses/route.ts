import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { periksaIzinApi } from "../../../../autentikasi/otorisasi-api";
import { validasiMasukanPeluncuranEvaluasi } from "../../../../validasi/peluncuran-evaluasi";
import type { mulaiEvaluasiLamaran } from "../../../../repositori/riwayat-automasi";

const batasUkuranPermintaanByte = 8 * 1024;
const batasWaktuWebhookMilidetik = 30_000;

export async function POST(permintaan: Request) {
  const otorisasi = await periksaIzinApi("evaluation:submit");
  if ("respons" in otorisasi) return otorisasi.respons;
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Basis data belum dikonfigurasi." }, { status: 503 });
  }
  if (!process.env.N8N_WEBHOOK_URL || !process.env.N8N_WEBHOOK_TOKEN) {
    return NextResponse.json({ error: "Konfigurasi webhook automasi belum lengkap." }, { status: 503 });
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
  let masukan: ReturnType<typeof validasiMasukanPeluncuranEvaluasi>;
  try {
    masukan = validasiMasukanPeluncuranEvaluasi(isi, permintaan.headers.get("idempotency-key"));
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Permintaan evaluasi tidak valid.",
    }, { status: 400 });
  }

  const repositori = await import("../../../../repositori/riwayat-automasi");
  const idKorelasi = randomUUID();
  let pekerjaan: Awaited<ReturnType<typeof mulaiEvaluasiLamaran>>;
  try {
    pekerjaan = await repositori.mulaiEvaluasiLamaran({
      ...masukan,
      idKorelasi,
      idPengguna: otorisasi.pengguna.id,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Lamaran tidak ditemukan.") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof Error && error.message === "Lamaran belum memiliki dokumen CV yang valid.") {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Error && error.message === "Lamaran yang sudah diputuskan HR tidak dapat dievaluasi ulang.") {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Error && error.message === "Kunci idempotensi telah dipakai untuk lamaran lain.") {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Gagal memulai evaluasi lamaran.", error);
    return NextResponse.json({ error: "Evaluasi lamaran tidak dapat dimulai." }, { status: 500 });
  }

  if (pekerjaan.duplikat) {
    if (pekerjaan.riwayat.status === "GAGAL") {
      return NextResponse.json({
        status: pekerjaan.riwayat.status,
        idKorelasi: pekerjaan.riwayat.idKorelasi,
        duplikat: true,
        pesan: "Gunakan endpoint percobaan ulang untuk melanjutkan evaluasi yang gagal.",
      }, { status: 409 });
    }
    return NextResponse.json({
      status: pekerjaan.riwayat.status,
      idKorelasi: pekerjaan.riwayat.idKorelasi,
      duplikat: true,
    }, { status: 200 });
  }

  try {
    const respons = await fetch(process.env.N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Webhook-Token": process.env.N8N_WEBHOOK_TOKEN,
      },
      body: JSON.stringify({
        idLamaran: masukan.idLamaran,
        idKorelasi,
        kunciIdempotensi: masukan.kunciIdempotensi,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(batasWaktuWebhookMilidetik),
    });
    if (!respons.ok) {
      console.error("Webhook n8n menolak permintaan evaluasi.", { status: respons.status, idKorelasi });
      await repositori.catatPerubahanRiwayatAutomasi({
        ...masukan,
        idKorelasi,
        status: "GAGAL",
        kodeKesalahan: "LAYANAN_AI_TIDAK_TERSEDIA",
      });
      return NextResponse.json({ error: "Webhook n8n menolak permintaan evaluasi." }, { status: 502 });
    }
    return NextResponse.json({ status: "SEDANG_BERJALAN", idKorelasi }, {
      status: 202,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Webhook n8n tidak dapat menerima permintaan evaluasi.", { idKorelasi, error });
    await repositori.catatPerubahanRiwayatAutomasi({
      ...masukan,
      idKorelasi,
      status: "GAGAL",
      kodeKesalahan: error instanceof Error && error.name === "TimeoutError"
        ? "LAYANAN_AI_TIMEOUT"
        : "KESALAHAN_INTERNAL",
    });
    return NextResponse.json({ error: "Webhook n8n tidak dapat menerima permintaan evaluasi." }, { status: 502 });
  }
}
