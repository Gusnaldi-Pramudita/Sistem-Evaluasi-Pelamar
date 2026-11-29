import { NextResponse } from "next/server";
import { periksaIzinApi } from "../../../../autentikasi/otorisasi-api";
import { validasiMasukanPercobaanUlang } from "../../../../validasi/riwayat-automasi";
import type { siapkanPercobaanUlang } from "../../../../repositori/riwayat-automasi";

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
  if (Number.isFinite(panjangKonten) && panjangKonten > 8 * 1024) {
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 8 KB." }, { status: 413 });
  }
  let teksIsi: string;
  try {
    teksIsi = await permintaan.text();
  } catch {
    return NextResponse.json({ error: "Isi permintaan tidak dapat dibaca." }, { status: 400 });
  }
  if (new TextEncoder().encode(teksIsi).byteLength > 8 * 1024) {
    return NextResponse.json({ error: "Ukuran permintaan melebihi batas 8 KB." }, { status: 413 });
  }
  let isi: unknown;
  try {
    isi = JSON.parse(teksIsi);
  } catch {
    return NextResponse.json({ error: "Isi permintaan bukan JSON yang valid." }, { status: 400 });
  }
  let masukan: ReturnType<typeof validasiMasukanPercobaanUlang>;
  try {
    masukan = validasiMasukanPercobaanUlang(isi);
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Data percobaan ulang tidak valid.",
    }, { status: 400 });
  }

  let riwayat: Awaited<ReturnType<typeof siapkanPercobaanUlang>>;
  try {
    const repositori = await import("../../../../repositori/riwayat-automasi");
    riwayat = await repositori.siapkanPercobaanUlang(masukan);
  } catch (error) {
    if (error instanceof Error && error.message === "Riwayat automasi tidak ditemukan.") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof Error && error.message === "Hanya automasi berstatus GAGAL yang dapat dicoba ulang.") {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Error && error.message.startsWith("Automasi telah mencapai batas ")) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Gagal menyiapkan percobaan ulang automasi.", error);
    return NextResponse.json({ error: "Percobaan ulang tidak dapat disiapkan." }, { status: 500 });
  }
  if (!riwayat.idLamaran) {
    return NextResponse.json({ error: "Riwayat automasi tidak lagi memiliki lamaran terkait." }, { status: 409 });
  }

  const repositoriRiwayat = await import("../../../../repositori/riwayat-automasi");
  try {
    const respons = await fetch(process.env.N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Webhook-Token": process.env.N8N_WEBHOOK_TOKEN,
      },
      body: JSON.stringify({
        idLamaran: riwayat.idLamaran,
        idKorelasi: riwayat.idKorelasi,
        kunciIdempotensi: riwayat.kunciIdempotensi,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(batasWaktuWebhookMilidetik),
    });
    if (!respons.ok) {
      console.error("Webhook n8n menolak percobaan ulang.", { status: respons.status });
      await repositoriRiwayat.catatPerubahanRiwayatAutomasi({
        ...masukan,
        idKorelasi: riwayat.idKorelasi,
        status: "GAGAL",
        kodeKesalahan: "LAYANAN_AI_TIDAK_TERSEDIA",
      });
      return NextResponse.json({ error: "Webhook n8n menolak percobaan ulang." }, { status: 502 });
    }
    return NextResponse.json({
      status: "PERCOBAAN_ULANG",
      idLamaran: riwayat.idLamaran,
      idKorelasi: riwayat.idKorelasi,
    }, { status: 202 });
  } catch (error) {
    console.error("Webhook n8n tidak dapat menerima percobaan ulang.", error);
    await repositoriRiwayat.catatPerubahanRiwayatAutomasi({
      ...masukan,
      idKorelasi: riwayat.idKorelasi,
      status: "GAGAL",
      kodeKesalahan: error instanceof Error && error.name === "TimeoutError"
        ? "LAYANAN_AI_TIMEOUT"
        : "KESALAHAN_INTERNAL",
    });
    return NextResponse.json({ error: "Webhook n8n tidak dapat menerima percobaan ulang." }, { status: 502 });
  }
}
