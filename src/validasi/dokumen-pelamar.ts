import { basename } from "node:path";

export const BATAS_UKURAN_CV_BYTE = 4 * 1024 * 1024;
export const BATAS_UKURAN_PERMINTAAN_CV_BYTE = 4.5 * 1024 * 1024;

export async function validasiDokumenCv(berkas: File) {
  const namaAsli = basename(berkas.name.replaceAll("\\", "/"))
    .replace(/[\u0000-\u001f\u007f]/g, "_")
    .trim()
    .slice(0, 255);
  if (!namaAsli || !namaAsli.toLowerCase().endsWith(".pdf")) {
    throw new Error("Nama berkas harus memiliki ekstensi PDF.");
  }
  if (berkas.type && berkas.type !== "application/pdf") {
    throw new Error("Tipe media berkas harus application/pdf.");
  }
  if (!berkas.size || berkas.size > BATAS_UKURAN_CV_BYTE) {
    throw new Error("CV tidak boleh kosong dan maksimal berukuran 4 MB.");
  }
  const bytes = Buffer.from(await berkas.arrayBuffer());
  if (bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new Error("Isi berkas tidak terdeteksi sebagai dokumen PDF.");
  }
  return { namaAsli, bytes };
}
