"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  FileText,
  LoaderCircle,
  Plus,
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
  namaPelamar: string;
  emailPelamar: string;
  teleponPelamar: string;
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

export default function EvaluasiClient({
  canSubmit,
  canCreatePosition,
}: {
  canSubmit: boolean;
  canCreatePosition: boolean;
}) {
  const { refreshApplicants } = useAppData();
  const [positions, setPositions] = useState<PosisiPekerjaan[]>([]);
  const [position, setPosition] = useState("");
  const [isLoadingPositions, setIsLoadingPositions] = useState(true);
  const [positionsError, setPositionsError] = useState("");
  const [showPositionForm, setShowPositionForm] = useState(false);
  const [newPositionName, setNewPositionName] = useState("");
  const [newPositionRequirements, setNewPositionRequirements] = useState("");
  const [isSavingPosition, setIsSavingPosition] = useState(false);
  const [positionSaveMessage, setPositionSaveMessage] = useState("");
  const [batchFiles, setBatchFiles] = useState<BatchFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const processedCount = batchFiles.filter((item) => item.status === "completed" || item.status === "failed").length;
  const progress = batchFiles.length ? Math.round((processedCount / batchFiles.length) * 100) : 0;
  const selectedPosition = positions.find((item) => item.id === position) ?? null;

  const ambilDaftarPosisi = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch("/api/posisi-pekerjaan", {
      cache: "no-store",
      signal,
    });
    const data = await bacaJson(response);
    if (!Array.isArray(data.posisi)) throw new Error("Bentuk data posisi pekerjaan tidak valid.");
    return data.posisi.filter((item): item is PosisiPekerjaan =>
      isRecord(item) &&
      typeof item.id === "string" &&
      typeof item.nama === "string" &&
      typeof item.uraian === "string",
    );
  }, []);

  const muatPosisi = useCallback(async (pilihId?: string) => {
    setIsLoadingPositions(true);
    setPositionsError("");
    try {
      const posisiValid = await ambilDaftarPosisi();
      setPositions(posisiValid);
      setPosition((current) => pilihId ?? (posisiValid.some((item) => item.id === current) ? current : posisiValid[0]?.id ?? ""));
    } catch (error) {
      setPositionsError(error instanceof Error ? error.message : "Daftar posisi pekerjaan tidak dapat dimuat.");
    } finally {
      setIsLoadingPositions(false);
    }
  }, [ambilDaftarPosisi]);

  useEffect(() => {
    const controller = new AbortController();
    void ambilDaftarPosisi(controller.signal)
      .then((posisiValid) => {
        if (controller.signal.aborted) return;
        setPositions(posisiValid);
        setPosition((current) => (posisiValid.some((item) => item.id === current) ? current : posisiValid[0]?.id ?? ""));
        setPositionsError("");
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setPositionsError(error instanceof Error ? error.message : "Daftar posisi pekerjaan tidak dapat dimuat.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingPositions(false);
      });
    return () => controller.abort();
  }, [ambilDaftarPosisi]);

  async function handleCreatePosition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSavingPosition(true);
    setPositionsError("");
    setPositionSaveMessage("");
    try {
      const response = await fetch("/api/posisi-pekerjaan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: newPositionName.trim(),
          uraian: newPositionRequirements.trim(),
        }),
      });
      const data = await bacaJson(response);
      const idBaru = isRecord(data.posisi) && typeof data.posisi.id === "string" ? data.posisi.id : undefined;
      setNewPositionName("");
      setNewPositionRequirements("");
      setShowPositionForm(false);
      setPositionSaveMessage("Posisi pekerjaan baru berhasil disimpan ke PostgreSQL.");
      await muatPosisi(idBaru);
    } catch (error) {
      setPositionsError(error instanceof Error ? error.message : "Posisi pekerjaan tidak dapat disimpan.");
    } finally {
      setIsSavingPosition(false);
    }
  }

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
        namaPelamar: "",
        emailPelamar: "",
        teleponPelamar: "",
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
      const payloadPelamar: Record<string, string | null> = { id: item.idPelamar };
      if (item.namaPelamar.trim()) payloadPelamar.nama = item.namaPelamar.trim();
      if (item.emailPelamar.trim()) payloadPelamar.alamatEmail = item.emailPelamar.trim();
      if (item.teleponPelamar.trim()) payloadPelamar.nomorTelepon = item.teleponPelamar.trim();

      const responsPelamar = await fetch("/api/pelamar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadPelamar),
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
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Evaluasi lamaran</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Evaluasi CV</h1>
          <p className="mt-2 text-sm text-slate-500">Setiap dokumen disimpan secara privat dan diproses melalui automasi yang terhubung ke lamaran.</p>
        </div>
        {canCreatePosition && (
          <button
            className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-xl border border-indigo-200 bg-white px-4 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50 sm:self-auto"
            onClick={() => {
              setShowPositionForm((open) => !open);
              setPositionSaveMessage("");
            }}
            type="button"
          >
            <Plus size={15} />
            {showPositionForm ? "Tutup form posisi" : "Tambah posisi pekerjaan"}
          </button>
        )}
      </header>

      {positionSaveMessage && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {positionSaveMessage}
        </p>
      )}

      {showPositionForm && canCreatePosition && (
        <form className="grid gap-4 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6" onSubmit={handleCreatePosition}>
          <div>
            <h2 className="text-base font-bold text-slate-900">Tambah posisi pekerjaan baru</h2>
            <p className="mt-1 text-xs text-slate-500">Posisi dan persyaratan akan langsung tersedia pada pilihan evaluasi dan digunakan sebagai acuan analisis AI.</p>
          </div>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Nama posisi pekerjaan
            <input
              className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              maxLength={120}
              onChange={(event) => setNewPositionName(event.target.value)}
              placeholder="Contoh: Senior Backend Engineer"
              required
              value={newPositionName}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Persyaratan dan uraian pekerjaan
            <textarea
              className="min-h-28 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              maxLength={10000}
              onChange={(event) => setNewPositionRequirements(event.target.value)}
              placeholder="Tuliskan kualifikasi wajib, pengalaman yang dibutuhkan, teknologi utama, dan tanggung jawab posisi."
              required
              value={newPositionRequirements}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              disabled={isSavingPosition}
              type="submit"
            >
              {isSavingPosition && <LoaderCircle className="animate-spin" size={15} />}
              Simpan posisi
            </button>
            <button
              className="h-10 rounded-xl px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              onClick={() => setShowPositionForm(false)}
              type="button"
            >
              Batal
            </button>
          </div>
        </form>
      )}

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
            {!isLoadingPositions && !positionsError && !positions.length && (
              <p className="text-xs font-normal text-slate-500">
                Belum ada posisi aktif. {canCreatePosition ? "Klik Tambah posisi pekerjaan di atas untuk membuat posisi pertama." : "Minta administrator menambahkan posisi pekerjaan sebelum mengirim evaluasi."}
              </p>
            )}
            {selectedPosition && (
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs font-normal leading-5 text-slate-600">
                <p className="font-semibold text-slate-700">Persyaratan posisi:</p>
                <p className="mt-1 whitespace-pre-line">{selectedPosition.uraian}</p>
              </div>
            )}
          </div>
          <div className="flex-1 rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-bold text-slate-800">Sebelum mengirim</p>
            <ul className="mt-2 space-y-2 text-xs leading-5 text-slate-500">
              <li className="flex gap-2"><FileText className="shrink-0 text-indigo-500" size={15} />Setiap CV disimpan dan dievaluasi terpisah.</li>
              <li className="flex gap-2"><FileText className="shrink-0 text-indigo-500" size={15} />Data pelamar opsional dapat diisi di bawah sebelum mengirim.</li>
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
              <li className="space-y-3 py-3" key={item.id}>
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="shrink-0 text-slate-400" size={17} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-700">{item.file.name}</span><span className={`mt-0.5 block text-xs ${item.status === "completed" ? "text-emerald-600" : item.status === "failed" ? "text-rose-600" : item.status === "uploading" || item.status === "running" ? "text-indigo-600" : "text-slate-400"}`}>{item.message || statusLabel(item.status)}</span></span>
                  {item.status === "uploading" || item.status === "running" ? <LoaderCircle className="shrink-0 animate-spin text-indigo-600" size={17} /> : null}
                  {item.status === "completed" && <CheckCircle2 className="shrink-0 text-emerald-600" size={18} />}
                  {item.status === "failed" && <>
                    <XCircle className="shrink-0 text-rose-600" size={18} />
                    {item.idLamaran && <button className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50" disabled={isLoading} onClick={() => updateFile(item.id, { status: "pending", message: "Menunggu percobaan ulang" })} type="button">Coba lagi</button>}
                  </>}
                  {item.status === "pending" && !isLoading && <span className="shrink-0 text-xs text-slate-400">{statusLabel(item.status)}</span>}
                </div>
                {item.status === "pending" && (
                  <div className="grid gap-2 pl-7 sm:grid-cols-3">
                    <input
                      aria-label={`Nama pelamar untuk ${item.file.name}`}
                      className="h-9 rounded-lg border border-slate-200 px-3 text-xs text-slate-700 outline-none focus:border-indigo-400"
                      disabled={isLoading}
                      maxLength={160}
                      onChange={(event) => updateFile(item.id, { namaPelamar: event.target.value })}
                      placeholder="Nama pelamar (opsional)"
                      value={item.namaPelamar}
                    />
                    <input
                      aria-label={`Email pelamar untuk ${item.file.name}`}
                      className="h-9 rounded-lg border border-slate-200 px-3 text-xs text-slate-700 outline-none focus:border-indigo-400"
                      disabled={isLoading}
                      maxLength={254}
                      onChange={(event) => updateFile(item.id, { emailPelamar: event.target.value })}
                      placeholder="Email pelamar (opsional)"
                      type="email"
                      value={item.emailPelamar}
                    />
                    <input
                      aria-label={`Nomor telepon pelamar untuk ${item.file.name}`}
                      className="h-9 rounded-lg border border-slate-200 px-3 text-xs text-slate-700 outline-none focus:border-indigo-400"
                      disabled={isLoading}
                      maxLength={32}
                      onChange={(event) => updateFile(item.id, { teleponPelamar: event.target.value })}
                      placeholder="Nomor telepon (opsional)"
                      value={item.teleponPelamar}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
