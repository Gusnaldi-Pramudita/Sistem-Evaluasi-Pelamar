"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  FileText,
  LoaderCircle,
  Sparkles,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { useAppData } from "../../../components/AppProvider";

const maxFileBytes = 4 * 1024 * 1024;
type PosisiPekerjaan = { id: string; nama: string; uraian: string };
type FileStatus = "pending" | "uploading" | "running" | "completed" | "failed";
type BatchFile = {
  id: string;
  file: File;
  status: FileStatus;
  message: string;
  idPelamar: string;
  kunciIdempotensi: string;
  idLamaran?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function bacaJson(respons: Response) {
  let data: unknown;
  try {
    data = await respons.json();
  } catch {
    throw new Error(`Server mengembalikan respons yang tidak valid (HTTP ${respons.status}).`);
  }
  if (!isRecord(data)) throw new Error("Bentuk respons server tidak valid.");
  if (!respons.ok) {
    throw new Error(typeof data.error === "string" ? data.error : `Permintaan gagal (HTTP ${respons.status}).`);
  }
  return data;
}

function statusLabel(status: FileStatus) {
  if (status === "uploading") return "Menyimpan lamaran dan dokumen CV...";
  if (status === "running") return "Automasi sedang berjalan";
  if (status === "completed") return "Hasil evaluasi tersimpan di PostgreSQL";
  if (status === "failed") return "Proses gagal; gunakan tombol coba lagi";
  return "Menunggu giliran";
}

export default function EvaluasiClient({ canSubmit }: { canSubmit: boolean }) {
  const { refreshApplicants } = useAppData();
  const [positions, setPositions] = useState<PosisiPekerjaan[]>([]);
  const [position, setPosition] = useState("");
  const [isLoadingPositions, setIsLoadingPositions] = useState(true);
  const [positionsError, setPositionsError] = useState("");
  const [batchFiles, setBatchFiles] = useState<BatchFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const processedCount = batchFiles.filter((item) => item.status === "completed" || item.status === "failed").length;
  const progress = batchFiles.length ? Math.round((processedCount / batchFiles.length) * 100) : 0;

  useEffect(() => {
    const controller = new AbortController();
    async function muatPosisi() {
      try {
        const response = await fetch("/api/posisi-pekerjaan", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await bacaJson(response);
        if (!Array.isArray(data.posisi)) throw new Error("Bentuk data posisi pekerjaan tidak valid.");
        const posisiValid = data.posisi.filter((item): item is PosisiPekerjaan =>
          isRecord(item) &&
          typeof item.id === "string" &&
          typeof item.nama === "string" &&
          typeof item.uraian === "string",
        );
        setPositions(posisiValid);
        setPosition(posisiValid[0]?.id ?? "");
      } catch (error) {
        if (!controller.signal.aborted) {
          setPositionsError(error instanceof Error ? error.message : "Daftar posisi pekerjaan tidak dapat dimuat.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoadingPositions(false);
      }
    }
    void muatPosisi();
    return () => controller.abort();
  }, []);

  function handleFilesChange(files: FileList | null) {
    const selected = Array.from(files ?? []);
    setErrorMessage("");
    setBatchFiles(selected.map((file, index) => {
      let message = "Menunggu giliran";
      let status: FileStatus = "pending";
      if (!file.name.toLowerCase().endsWith(".pdf") || (file.type && file.type !== "application/pdf")) {
        status = "failed";
        message = "Format file harus PDF.";
      } else if (file.size === 0 || file.size > maxFileBytes) {
        status = "failed";
        message = file.size === 0 ? "File kosong." : "Ukuran file melebihi 4 MB.";
      }
      return {
        id: `${file.name}-${file.lastModified}-${index}`,
        file,
        status,
        message,
        idPelamar: crypto.randomUUID(),
        kunciIdempotensi: crypto.randomUUID(),
      };
    }));
  }

  function updateFile(id: string, update: Partial<BatchFile>) {
    setBatchFiles((current) => current.map((item) => item.id === id ? { ...item, ...update } : item));
  }

  async function tungguAutomasi(idKorelasi: string) {
    for (let percobaan = 0; percobaan < 80; percobaan += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const parameter = new URLSearchParams({ halaman: "1", batas: "10", cari: idKorelasi });
      const respons = await fetch(`/api/automasi/riwayat?${parameter}`, { cache: "no-store" });
      const data = await bacaJson(respons);
      if (!Array.isArray(data.riwayat)) throw new Error("Bentuk riwayat automasi tidak valid.");
      const riwayat = data.riwayat.find((item) => isRecord(item) && item.idKorelasi === idKorelasi);
      if (isRecord(riwayat) && (riwayat.status === "BERHASIL" || riwayat.status === "GAGAL")) {
        return riwayat.status;
      }
    }
    return "SEDANG_BERJALAN";
  }

  async function prosesItem(item: BatchFile) {
    updateFile(item.id, { status: "uploading", message: "Menyimpan lamaran dan dokumen CV..." });
    try {
      const responsPelamar = await fetch("/api/pelamar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.idPelamar }),
      });
      const dataPelamar = await bacaJson(responsPelamar);
      if (!isRecord(dataPelamar.pelamar) || typeof dataPelamar.pelamar.id !== "string") {
        throw new Error("Server tidak mengembalikan identifier pelamar.");
      }

      const responsLamaran = await fetch("/api/lamaran", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": item.kunciIdempotensi,
        },
        body: JSON.stringify({ idPelamar: dataPelamar.pelamar.id, idPosisi: position }),
      });
      const dataLamaran = await bacaJson(responsLamaran);
      if (!isRecord(dataLamaran.lamaran) || typeof dataLamaran.lamaran.id !== "string") {
        throw new Error("Server tidak mengembalikan identifier lamaran.");
      }
      const idLamaran = dataLamaran.lamaran.id;
      updateFile(item.id, { idLamaran });

      const formulir = new FormData();
      formulir.append("cv_file", item.file, item.file.name);
      const responsDokumen = await fetch(`/api/lamaran/${encodeURIComponent(idLamaran)}/dokumen`, {
        method: "POST",
        body: formulir,
      });
      await bacaJson(responsDokumen);

      const responsEvaluasi = await fetch("/api/evaluasi/proses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": item.kunciIdempotensi,
        },
        body: JSON.stringify({ idLamaran }),
      });
      let dataEvaluasi: Record<string, unknown>;
      try {
        const data: unknown = await responsEvaluasi.json();
        if (!isRecord(data)) throw new Error("Bentuk respons evaluasi tidak valid.");
        dataEvaluasi = data;
      } catch {
        throw new Error(`Server mengembalikan respons evaluasi yang tidak valid (HTTP ${responsEvaluasi.status}).`);
      }

      if (responsEvaluasi.status === 409 && dataEvaluasi.status === "GAGAL") {
        const responsUlang = await fetch("/api/automasi/ulangi", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": item.kunciIdempotensi,
          },
          body: JSON.stringify({ idLamaran, kunciIdempotensi: item.kunciIdempotensi }),
        });
        dataEvaluasi = await bacaJson(responsUlang);
      } else if (!responsEvaluasi.ok) {
        throw new Error(typeof dataEvaluasi.error === "string" ? dataEvaluasi.error : `Evaluasi gagal (HTTP ${responsEvaluasi.status}).`);
      }

      if (typeof dataEvaluasi.idKorelasi !== "string") {
        throw new Error("Server tidak mengembalikan ID korelasi automasi.");
      }
      updateFile(item.id, { status: "running", message: "Automasi sedang berjalan; menunggu hasil..." });
      const status = await tungguAutomasi(dataEvaluasi.idKorelasi);
      if (status === "BERHASIL") {
        updateFile(item.id, { status: "completed", message: "Hasil evaluasi tersimpan di PostgreSQL" });
        try {
          await refreshApplicants();
        } catch {
          setErrorMessage("Evaluasi tersimpan, tetapi daftar lamaran perlu dimuat ulang.");
        }
      } else if (status === "GAGAL") {
        updateFile(item.id, { status: "failed", message: "Automasi gagal; coba lagi untuk mengulang proses." });
      } else {
        updateFile(item.id, { status: "running", message: "Masih diproses di latar belakang; status tersedia di Ringkasan." });
      }
    } catch (error) {
      updateFile(item.id, {
        status: "failed",
        message: error instanceof Error ? error.message : "Lamaran tidak dapat diproses.",
      });
    }
  }

  async function handleBatchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    const pendingFiles = batchFiles.filter((item) => item.status === "pending");
    if (!pendingFiles.length) {
      setErrorMessage("Pilih setidaknya satu file PDF yang valid.");
      return;
    }
    if (!position) {
      setErrorMessage("Pilih posisi pekerjaan yang tersedia.");
      return;
    }

    setIsLoading(true);
    try {
      for (const item of pendingFiles) await prosesItem(item);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Evaluasi lamaran</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Evaluasi CV</h1>
        <p className="mt-2 text-sm text-slate-500">Setiap dokumen disimpan secara privat dan diproses melalui automasi yang terhubung ke lamaran.</p>
      </header>

      <form className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:grid-cols-[1.1fr_.9fr]" onSubmit={handleBatchSubmit}>
        <div className="grid content-start gap-2 text-sm font-semibold text-slate-700">
          <label htmlFor="cv-files">Dokumen CV (PDF)</label>
          <label className="flex min-h-56 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-5 py-7 text-center transition hover:border-indigo-300 hover:bg-indigo-50/40">
            <input
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={isLoading}
              id="cv-files"
              multiple
              onChange={(event) => {
                handleFilesChange(event.currentTarget.files);
                event.currentTarget.value = "";
              }}
              type="file"
            />
            <span className="grid size-12 place-items-center rounded-2xl bg-indigo-100 text-indigo-600"><UploadCloud size={23} /></span>
            <strong className="mt-4 text-sm text-slate-800">{batchFiles.length ? `${batchFiles.length} file dipilih` : "Pilih beberapa CV berformat PDF"}</strong>
            <span className="mt-1 text-xs text-slate-500">PDF saja · Maksimal 4 MB per file</span>
          </label>
          {batchFiles.length > 0 && (
            <button
              className="justify-self-start text-xs font-semibold text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
              disabled={isLoading}
              onClick={() => setBatchFiles([])}
              type="button"
            >
              Hapus semua file
            </button>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className="grid gap-2 text-sm font-semibold text-slate-700">
            <label htmlFor="applicant-position">Posisi yang dilamar</label>
            <select className="h-12 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50" disabled={isLoading || isLoadingPositions || !positions.length} id="applicant-position" onChange={(event) => setPosition(event.target.value)} value={position}>
              {isLoadingPositions && <option value="">Memuat posisi pekerjaan...</option>}
              {!isLoadingPositions && !positions.length && <option value="">Belum ada posisi aktif</option>}
              {positions.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
            </select>
            {positionsError && <p className="text-xs font-normal text-rose-700" role="alert">{positionsError}</p>}
            {!isLoadingPositions && !positionsError && !positions.length && <p className="text-xs font-normal text-slate-500">Minta administrator menambahkan posisi pekerjaan sebelum mengirim evaluasi.</p>}
          </div>
          <div className="flex-1 rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-800">Sebelum mengirim</p>
            <ul className="mt-2 space-y-2 text-xs leading-5 text-slate-500">
              <li className="flex gap-2"><FileText className="shrink-0 text-indigo-500" size={15} />Setiap CV disimpan dan dievaluasi terpisah.</li>
              <li className="flex gap-2"><FileText className="shrink-0 text-indigo-500" size={15} />Hasil dan status lamaran dimuat dari PostgreSQL.</li>
            </ul>
          </div>
          <button className="flex h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50" disabled={!canSubmit || isLoading || isLoadingPositions || !positions.length || !batchFiles.some((item) => item.status === "pending")} type="submit">
            {isLoading ? <><LoaderCircle className="animate-spin" size={17} /> Sedang memproses CV...</> : <><Sparkles size={17} /> {batchFiles.some((item) => item.status === "pending") ? `Kirim ${batchFiles.filter((item) => item.status === "pending").length} CV` : "Pilih CV"}</>}
          </button>
          {!canSubmit && <p className="text-xs text-slate-500">Akun Anda tidak memiliki izin untuk mengirim evaluasi.</p>}
        </div>
        {errorMessage && <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 lg:col-span-2" role="alert">{errorMessage}</p>}
      </form>

      {batchFiles.length > 0 && (
        <section aria-label="Progres evaluasi CV" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="font-bold text-slate-900">Progres lamaran</h2><p className="mt-1 text-xs text-slate-500">{processedCount} dari {batchFiles.length} CV selesai atau gagal diproses</p></div>
            <span className="text-sm font-bold text-indigo-700">{progress}%</span>
          </div>
          <div aria-label={`Progres ${progress}%`} className="h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemax={100} aria-valuemin={0} aria-valuenow={progress}>
            <div className="h-full rounded-full bg-indigo-600 transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <ul className="divide-y divide-slate-100">
            {batchFiles.map((item) => (
              <li className="flex min-w-0 items-center gap-3 py-3" key={item.id}>
                <FileText className="shrink-0 text-slate-400" size={17} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-700">{item.file.name}</span><span className={`mt-0.5 block text-xs ${item.status === "completed" ? "text-emerald-600" : item.status === "failed" ? "text-rose-600" : item.status === "uploading" || item.status === "running" ? "text-indigo-600" : "text-slate-400"}`}>{item.message || statusLabel(item.status)}</span></span>
                {item.status === "uploading" || item.status === "running" ? <LoaderCircle className="shrink-0 animate-spin text-indigo-600" size={17} /> : null}
                {item.status === "completed" && <CheckCircle2 className="shrink-0 text-emerald-600" size={18} />}
                {item.status === "failed" && <>
                  <XCircle className="shrink-0 text-rose-600" size={18} />
                  {item.idLamaran && <button className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50" disabled={isLoading} onClick={() => updateFile(item.id, { status: "pending", message: "Menunggu percobaan ulang" })} type="button">Coba lagi</button>}
                </>}
                {item.status === "pending" && !isLoading && <span className="shrink-0 text-xs text-slate-400">{statusLabel(item.status)}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
