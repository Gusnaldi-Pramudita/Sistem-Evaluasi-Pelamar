import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionUser } from "../../../lib/auth";
import { validasiHasilEvaluasi } from "../../../validasi/hasil-evaluasi";

const urlWebhook = process.env.N8N_WEBHOOK_URL;
const tokenWebhook = process.env.N8N_WEBHOOK_TOKEN;
const batasUkuranUnggahByte = 4 * 1024 * 1024;
const batasUkuranPermintaanByte = 4.5 * 1024 * 1024;
const batasWaktuWebhookMilidetik = 30_000;

export async function POST(permintaan: Request) {
  const tokenSesi = (await cookies()).get("seleva_session")?.value;
  const pengguna = await getSessionUser(tokenSesi);
  if (!pengguna) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  if (pengguna.mustChangePassword) return NextResponse.json({ error: "Ganti password awal sebelum menggunakan workspace." }, { status: 403 });
  if (!pengguna.permissions.includes("evaluation:submit")) {
    return NextResponse.json({ error: "Akun tidak memiliki izin mengirim evaluasi." }, { status: 403 });
  }
  if (!urlWebhook || !tokenWebhook) {
    return NextResponse.json({ error: "Konfigurasi webhook evaluasi belum lengkap." }, { status: 503 });
  }

  const panjangKonten = Number(permintaan.headers.get("content-length"));
  if (Number.isFinite(panjangKonten) && panjangKonten > batasUkuranPermintaanByte) {
    return NextResponse.json({ error: "Ukuran request melebihi batas upload 4 MB." }, { status: 413 });
  }

  try {
    const formulir = await permintaan.formData();
    const berkas = formulir.get("cv_file");
    const posisi = formulir.get("posisi");
    if (!(berkas instanceof File) || typeof posisi !== "string" || !posisi.trim()) {
      return NextResponse.json({ error: "Sertakan posisi dan satu file CV PDF." }, { status: 400 });
    }
    if (!berkas.name.toLowerCase().endsWith(".pdf") || (berkas.type && berkas.type !== "application/pdf")) {
      return NextResponse.json({ error: "File yang diunggah harus berformat PDF." }, { status: 400 });
    }
    if (!berkas.size || berkas.size > batasUkuranUnggahByte) {
      return NextResponse.json({ error: "PDF tidak boleh kosong dan maksimal berukuran 4 MB." }, { status: 413 });
    }
    const awalanPdf = new Uint8Array(await berkas.slice(0, 5).arrayBuffer());
    if (new TextDecoder().decode(awalanPdf) !== "%PDF-") {
      return NextResponse.json({ error: "Isi berkas tidak terdeteksi sebagai dokumen PDF." }, { status: 400 });
    }

    const formulirWebhook = new FormData();
    formulirWebhook.append("posisi", posisi.trim());
    formulirWebhook.append("cv_file", berkas, berkas.name);
    let respons: Response;
    try {
      respons = await fetch(urlWebhook, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "X-Webhook-Token": tokenWebhook,
        },
        body: formulirWebhook,
        cache: "no-store",
        signal: AbortSignal.timeout(batasWaktuWebhookMilidetik),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        return NextResponse.json({ error: "Webhook n8n melewati batas waktu respons." }, { status: 504 });
      }
      return NextResponse.json({ error: "Tidak dapat terhubung ke webhook n8n." }, { status: 502 });
    }

    const teksRespons = await respons.text();
    let data: unknown = teksRespons;
    try {
      data = JSON.parse(teksRespons);
    } catch {
      // n8n dapat mengembalikan teks biasa.
    }
    if (!respons.ok) {
      return NextResponse.json({
        error: "Webhook mengembalikan kesalahan.",
      }, { status: respons.status });
    }
    try {
      return NextResponse.json(validasiHasilEvaluasi(data));
    } catch {
      return NextResponse.json(
        { error: "Webhook tidak mengembalikan bukti evaluasi terstruktur yang valid." },
        { status: 502 },
      );
    }
  } catch (error) {
    const rincian = error instanceof Error ? error.message : "Kesalahan permintaan tidak diketahui.";
    return NextResponse.json({ error: "Permintaan evaluasi tidak dapat diproses.", detail: rincian }, { status: 400 });
  }
}
