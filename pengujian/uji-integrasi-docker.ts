import assert from "node:assert/strict";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const alamatAplikasi = process.env.URL_APLIKASI_INTERNAL ?? "http://aplikasi:3000";
const urlBasisData = process.env.DATABASE_URL;
if (!urlBasisData) throw new Error("DATABASE_URL diperlukan untuk pengujian integrasi.");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: urlBasisData }) });
const idPengguna = randomUUID();
const idPenggunaPeninjau = randomUUID();
const idPelamar = randomUUID();
const namaPengguna = `uji-${randomUUID().replaceAll("-", "").slice(0, 20)}`;
const kataSandi = `Uji-${randomBytes(24).toString("base64url")}`;
const kunciIdempotensi = `uji:${randomUUID()}`;
const idPosisi = { nilai: "" };
const idLamaran = { nilai: "" };
const kunciDokumen = { nilai: "" };

function hashKataSandi(nilai: string) {
  const garam = randomBytes(16);
  return `${garam.toString("base64url")}.${scryptSync(nilai, garam, 64).toString("base64url")}`;
}

async function bacaJson(respons: Response) {
  const isi: unknown = await respons.json();
  assert.equal(typeof isi, "object");
  assert.notEqual(isi, null);
  return isi as Record<string, unknown>;
}

async function masuk(nama: string) {
  const respons = await fetch(`${alamatAplikasi}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: nama, password: kataSandi }),
  });
  assert.equal(respons.status, 200, "Login pengguna sintetis harus berhasil.");
  const kuki = respons.headers.get("set-cookie")?.match(/seleva_session=([^;]+)/)?.[1];
  assert.ok(kuki, "Respons login harus mengatur cookie sesi.");
  return `seleva_session=${kuki}`;
}

async function minta(
  jalur: string,
  kuki: string,
  metode = "GET",
  isi?: unknown,
  headerTambahan: Record<string, string> = {},
) {
  return fetch(`${alamatAplikasi}${jalur}`, {
    method: metode,
    headers: {
      Cookie: kuki,
      ...(isi === undefined ? {} : { "Content-Type": "application/json" }),
      ...headerTambahan,
    },
    ...(isi === undefined ? {} : { body: JSON.stringify(isi) }),
  });
}

async function buatPengguna(
  id: string,
  nama: string,
  kodePeran: string,
  izin: string[],
) {
  const peran = await prisma.peran.findUnique({ where: { kode: kodePeran } });
  assert.ok(peran, `Peran ${kodePeran} harus tersedia.`);
  await prisma.pengguna.create({
    data: {
      id,
      nama: "Akun Pengujian Sintetis",
      username: nama,
      hashKataSandi: hashKataSandi(kataSandi),
      idPeran: peran.id,
      izin,
      aktif: true,
      wajibGantiKataSandi: false,
    },
  });
}

async function jalankanPengujian() {
  const izinAdmin = [
    "dashboard:view",
    "evaluation:view",
    "evaluation:submit",
    "summary:view",
    "summary:export",
    "users:manage",
    "settings:view",
    "help:view",
  ];
  await buatPengguna(idPengguna, namaPengguna, "super_admin", izinAdmin);
  await buatPengguna(idPenggunaPeninjau, `${namaPengguna}-lihat`, "peninjau", [
    "dashboard:view",
    "summary:view",
    "help:view",
  ]);
  const kukiAdmin = await masuk(namaPengguna);
  const kukiPeninjau = await masuk(`${namaPengguna}-lihat`);

  const tanpaSesi = await fetch(`${alamatAplikasi}/api/lamaran`);
  assert.equal(tanpaSesi.status, 401, "Endpoint lamaran harus menolak sesi yang hilang.");

  const posisiRespons = await minta("/api/posisi-pekerjaan", kukiAdmin, "POST", {
    nama: `Posisi Sintetis ${randomUUID()}`,
    uraian: "Posisi sementara untuk uji integrasi dan akan dibersihkan.",
  });
  assert.equal(posisiRespons.status, 201, "Pembuatan posisi melalui API harus berhasil.");
  const posisiIsi = await bacaJson(posisiRespons);
  assert.equal(typeof posisiIsi.posisi, "object");
  idPosisi.nilai = String((posisiIsi.posisi as Record<string, unknown>).id);

  const posisiDitolak = await minta("/api/posisi-pekerjaan", kukiPeninjau, "POST", {
    nama: `Posisi Terlarang ${randomUUID()}`,
    uraian: "Akun peninjau tidak boleh membuat posisi.",
  });
  assert.equal(posisiDitolak.status, 403, "Otorisasi harus menolak peninjau yang tidak berwenang.");

  const dataPelamar = {
    id: idPelamar,
    nama: "Pelamar Sintetis Uji",
    alamatEmail: `${namaPengguna}@contoh.invalid`,
    nomorTelepon: null,
  };
  const pelamarPertama = await minta("/api/pelamar", kukiAdmin, "POST", dataPelamar);
  assert.equal(pelamarPertama.status, 201);
  const pelamarDuplikat = await minta("/api/pelamar", kukiAdmin, "POST", dataPelamar);
  assert.equal(pelamarDuplikat.status, 200, "Identifier pelamar stabil harus idempoten.");

  const dataLamaran = { idPelamar, idPosisi: idPosisi.nilai };
  const headerIdempotensi = { "Idempotency-Key": kunciIdempotensi };
  const lamaranPertama = await minta("/api/lamaran", kukiAdmin, "POST", dataLamaran, headerIdempotensi);
  assert.equal(lamaranPertama.status, 201);
  const lamaranIsi = await bacaJson(lamaranPertama);
  assert.equal(typeof lamaranIsi.lamaran, "object");
  idLamaran.nilai = String((lamaranIsi.lamaran as Record<string, unknown>).id);
  const lamaranDuplikat = await minta("/api/lamaran", kukiAdmin, "POST", dataLamaran, headerIdempotensi);
  assert.equal(lamaranDuplikat.status, 200, "Idempotency-Key harus mencegah duplikasi lamaran.");

  const pdfTeks = [
    "%PDF-1.4",
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    "4 0 obj << /Length 74 >> stream",
    "BT /F1 12 Tf 72 720 Td (CV Sintetis Uji Integrasi: Node.js PostgreSQL) Tj ET",
    "endstream endobj",
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    "trailer << /Root 1 0 R >>",
    "%%EOF",
  ].join("\n");
  const formulir = new FormData();
  formulir.append(
    "cv_file",
    new Blob([pdfTeks], { type: "application/pdf" }),
    "cv-sintetis.pdf",
  );
  const unggahPertama = await fetch(`${alamatAplikasi}/api/lamaran/${idLamaran.nilai}/dokumen`, {
    method: "POST",
    headers: { Cookie: kukiAdmin },
    body: formulir,
  });
  assert.equal(unggahPertama.status, 201, "Unggah PDF sintetis harus tersimpan.");
  const unggahDuplikat = await fetch(`${alamatAplikasi}/api/lamaran/${idLamaran.nilai}/dokumen`, {
    method: "POST",
    headers: { Cookie: kukiAdmin },
    body: formulir,
  });
  assert.equal(unggahDuplikat.status, 200, "Dokumen dengan hash sama harus dideduplikasi.");

  const evaluasi = await minta(
    "/api/evaluasi/proses",
    kukiAdmin,
    "POST",
    { idLamaran: idLamaran.nilai },
    headerIdempotensi,
  );
  if (evaluasi.status === 202) {
    const duplikatEvaluasi = await minta(
      "/api/evaluasi/proses",
      kukiAdmin,
      "POST",
      { idLamaran: idLamaran.nilai },
      headerIdempotensi,
    );
    assert.equal(duplikatEvaluasi.status, 200, "Pengiriman ulang dengan kunci sama harus idempoten.");
    const dupIsi = await bacaJson(duplikatEvaluasi);
    assert.equal(dupIsi.duplikat, true);

    let riwayatAkhir: { status: string; idEksekusiN8n: string | null } | null = null;
    for (let i = 0; i < 45; i += 1) {
      await new Promise((r) => setTimeout(r, 1000));
      const r = await prisma.riwayatAutomasi.findUnique({
        where: { kunciIdempotensi },
        select: { status: true, idEksekusiN8n: true },
      });
      if (r && (r.status === "BERHASIL" || r.status === "GAGAL")) {
        riwayatAkhir = r;
        break;
      }
    }
    assert.ok(riwayatAkhir, "Workflow n8n aktif harus menyelesaikan pemrosesan.");
    assert.equal(riwayatAkhir.status, "BERHASIL", "Evaluasi AI Gemini melalui n8n harus berhasil.");
    assert.ok(riwayatAkhir.idEksekusiN8n, "ID eksekusi n8n harus tercatat.");
    const hasil = await prisma.hasilEvaluasi.findMany({
      where: { idLamaran: idLamaran.nilai },
      select: { id: true, status: true, penyediaModel: true },
    });
    assert.equal(hasil.length, 1, "Hasil evaluasi AI harus tersimpan satu kali.");
    assert.equal(hasil[0].status, "BERHASIL");
    const retryDitolak = await minta("/api/automasi/ulangi", kukiAdmin, "POST", {
      idLamaran: idLamaran.nilai,
      kunciIdempotensi,
    });
    assert.equal(retryDitolak.status, 409, "Retry harus ditolak untuk evaluasi yang sudah berhasil.");
  } else {
    assert.equal(evaluasi.status, 502, "Webhook yang belum aktif harus menghasilkan kegagalan yang tercatat.");
    const duplikatEvaluasi = await minta(
      "/api/evaluasi/proses",
      kukiAdmin,
      "POST",
      { idLamaran: idLamaran.nilai },
      headerIdempotensi,
    );
    assert.equal(duplikatEvaluasi.status, 409, "Pengiriman ulang yang gagal harus diarahkan ke endpoint retry.");

    const percobaanUlang = await minta("/api/automasi/ulangi", kukiAdmin, "POST", {
      idLamaran: idLamaran.nilai,
      kunciIdempotensi,
    });
    assert.equal(percobaanUlang.status, 502, "Retry harus gagal dengan aman saat workflow belum aktif.");
    const percobaanUlangKedua = await minta("/api/automasi/ulangi", kukiAdmin, "POST", {
      idLamaran: idLamaran.nilai,
      kunciIdempotensi,
    });
    assert.equal(percobaanUlangKedua.status, 502, "Percobaan kedua harus tetap gagal dengan aman.");
    const percobaanUlangDiLuarBatas = await minta("/api/automasi/ulangi", kukiAdmin, "POST", {
      idLamaran: idLamaran.nilai,
      kunciIdempotensi,
    });
    assert.equal(percobaanUlangDiLuarBatas.status, 409, "Percobaan ulang harus dibatasi maksimal tiga kali.");
    const riwayat = await prisma.riwayatAutomasi.findUnique({
      where: { kunciIdempotensi },
      select: { status: true, jumlahPercobaan: true },
    });
    assert.deepEqual(riwayat, { status: "GAGAL", jumlahPercobaan: 3 });
  }

  const tinjauan = await minta("/api/tinjauan-hr", kukiAdmin, "POST", {
    idLamaran: idLamaran.nilai,
    keputusan: "DITINJAU_ULANG",
    catatan: "Tinjauan sementara dari pengujian sintetis.",
  });
  assert.equal(tinjauan.status, 201, "Tinjauan HR harus disimpan melalui API.");
  const verifikasiTinjauanTanpaToken = await fetch(
    `${alamatAplikasi}/api/automasi/tinjauan/${idLamaran.nilai}`,
    { headers: { Cookie: kukiAdmin } },
  );
  assert.equal(verifikasiTinjauanTanpaToken.status, 401, "Endpoint verifikasi notifikasi harus menolak sesi pengguna biasa.");

  const daftarLamaran = await minta("/api/lamaran?halaman=1&batas=100", kukiAdmin);
  assert.equal(daftarLamaran.status, 200);
  const daftarIsi = await bacaJson(daftarLamaran);
  assert.equal(Array.isArray(daftarIsi.lamaran), true);
  assert.equal(
    (daftarIsi.lamaran as Array<Record<string, unknown>>).some((item) => item.id === idLamaran.nilai),
    true,
    "Lamaran tersimpan harus tersedia lagi dari PostgreSQL.",
  );

  const tanpaTokenAutomasi = await minta("/api/evaluasi/hasil", kukiAdmin, "POST", {});
  assert.equal(tanpaTokenAutomasi.status, 401, "Endpoint hasil harus menolak pemanggilan tanpa token automasi.");
  console.log("Lulus: autentikasi, otorisasi, posisi, pelamar, lamaran, idempotensi, unggah PDF, retry, dan tinjauan HR.");
}

async function main() {
  try {
    await jalankanPengujian();
  } finally {
    if (idLamaran.nilai) {
      const dokumen = await prisma.dokumenPelamar.findFirst({
        where: { idLamaran: idLamaran.nilai },
        select: { kunciPenyimpanan: true },
      });
      kunciDokumen.nilai = dokumen?.kunciPenyimpanan ?? "";
    }
    await prisma.$transaction(async (transaksi) => {
      await transaksi.riwayatAutomasi.deleteMany({ where: { kunciIdempotensi } });
      const evalIds = idLamaran.nilai
        ? (await transaksi.hasilEvaluasi.findMany({ where: { idLamaran: idLamaran.nilai }, select: { id: true } })).map((e) => e.id)
        : [];
      await transaksi.logAktivitas.deleteMany({
        where: {
          OR: [
            { idPengguna: { in: [idPengguna, idPenggunaPeninjau] } },
            ...(idLamaran.nilai ? [{ idEntitas: idLamaran.nilai }] : []),
            ...(evalIds.length ? [{ idEntitas: { in: evalIds } }] : []),
            { idEntitas: idPelamar },
            ...(idPosisi.nilai ? [{ idEntitas: idPosisi.nilai }] : []),
          ],
        },
      });
      if (idLamaran.nilai) await transaksi.lamaran.deleteMany({ where: { id: idLamaran.nilai } });
      await transaksi.pelamar.deleteMany({ where: { id: idPelamar } });
      if (idPosisi.nilai) await transaksi.posisiPekerjaan.deleteMany({ where: { id: idPosisi.nilai } });
      await transaksi.pengguna.deleteMany({ where: { id: { in: [idPengguna, idPenggunaPeninjau] } } });
    });
    console.log(`KUNCI_DOKUMEN_UJI=${kunciDokumen.nilai || "TIDAK_ADA"}`);
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error("Uji integrasi Docker gagal.", error);
  process.exitCode = 1;
});
