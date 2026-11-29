"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";

interface ApplicantData {
  nama: string;
  posisi: string;
  ringkasan_ai: string;
  kelebihan: string[];
  kekurangan: string[];
  informasiBelumTersedia: string[];
  pertanyaanWawancara: string[];
  evaluasi_lengkap: string;
}

interface EvaluationDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataApplicant: ApplicantData;
  idLamaran: string | null;
  canReview: boolean;
  keputusanTinjauan: string | null;
  catatanTinjauan: string | null;
  onSaveReview: (keputusan: "DITERIMA" | "DITOLAK" | "DITINJAU_ULANG", catatan: string) => Promise<void>;
}

export default function EvaluationDetailModal({
  isOpen,
  onClose,
  dataApplicant,
  idLamaran,
  canReview,
  keputusanTinjauan,
  catatanTinjauan,
  onSaveReview,
}: EvaluationDetailModalProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  async function simpanTinjauan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setSaveError("");
    try {
      const formulir = new FormData(event.currentTarget);
      const nilaiKeputusan = formulir.get("keputusan");
      if (nilaiKeputusan !== "DITERIMA" && nilaiKeputusan !== "DITOLAK" && nilaiKeputusan !== "DITINJAU_ULANG") {
        throw new Error("Keputusan tinjauan tidak valid.");
      }
      const nilaiCatatan = formulir.get("catatan");
      if (typeof nilaiCatatan !== "string") throw new Error("Catatan tinjauan tidak valid.");
      await onSaveReview(nilaiKeputusan, nilaiCatatan);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Tinjauan HR tidak dapat disimpan.");
    } finally {
      setIsSaving(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm animate-[evaluation-modal-fade-in_240ms_ease-out_both] motion-reduce:animate-none sm:p-6"
      onClick={onClose}
    >
      <div
        aria-labelledby="evaluation-detail-title"
        aria-modal="true"
        className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-white/70 bg-white shadow-[0_24px_80px_-20px_rgba(15,23,42,0.4)] animate-[evaluation-modal-enter_320ms_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7 sm:py-6">
          <div className="min-w-0">
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-500">
              Detail evaluasi kandidat
            </p>
            <h2
              className="break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
              id="evaluation-detail-title"
            >
              {dataApplicant.nama}
            </h2>
            <p className="mt-1 text-sm text-slate-500">{dataApplicant.posisi}</p>
          </div>
          <button
            aria-label="Tutup detail evaluasi"
            className="shrink-0 rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </header>

        <div className="max-h-[min(72vh,680px)] space-y-6 overflow-y-auto px-5 py-6 sm:px-7">
          <p className="rounded-xl bg-slate-50 px-4 py-3.5 text-sm leading-6 text-slate-600">
            {dataApplicant.ringkasan_ai}
          </p>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-emerald-700">
                <CheckCircle2 aria-hidden="true" size={18} />
                Bukti yang ditemukan
              </h3>
              <ul className="space-y-2.5">
                {dataApplicant.kelebihan.map((item, index) => (
                  <li className="flex items-start gap-2.5 text-sm leading-5 text-slate-600" key={`${item}-${index}`}>
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-emerald-500"
                      size={16}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-rose-700">
                <XCircle aria-hidden="true" size={18} />
                Aspek yang perlu diverifikasi
              </h3>
              <ul className="space-y-2.5">
                {dataApplicant.kekurangan.map((item, index) => (
                  <li className="flex items-start gap-2.5 text-sm leading-5 text-slate-600" key={`${item}-${index}`}>
                    <XCircle
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-rose-500"
                      size={16}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {dataApplicant.informasiBelumTersedia.length > 0 && (
            <section aria-label="Informasi yang belum tersedia">
              <h3 className="mb-3 text-sm font-bold text-amber-800">Informasi yang belum tersedia</h3>
              <ul className="list-inside list-disc space-y-2 text-sm leading-5 text-slate-600">
                {dataApplicant.informasiBelumTersedia.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
              </ul>
            </section>
          )}

          {dataApplicant.pertanyaanWawancara.length > 0 && (
            <section aria-label="Pertanyaan wawancara">
              <h3 className="mb-3 text-sm font-bold text-indigo-800">Pertanyaan wawancara yang dapat dipertimbangkan HR</h3>
              <ul className="list-inside list-disc space-y-2 text-sm leading-5 text-slate-600">
                {dataApplicant.pertanyaanWawancara.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
              </ul>
            </section>
          )}

          <section
            aria-label="Evaluasi lengkap"
            className="rounded-xl border border-indigo-100 bg-indigo-50/80 p-4 sm:p-5"
          >
            <h3 className="mb-2 text-sm font-bold text-indigo-950">Evaluasi lengkap</h3>
            <p className="whitespace-pre-line text-sm leading-6 text-indigo-900/80">
              {dataApplicant.evaluasi_lengkap}
            </p>
          </section>

          <section aria-label="Tinjauan HR" className="rounded-xl border border-slate-200 p-4 sm:p-5">
            <h3 className="text-sm font-bold text-slate-900">Tinjauan dan keputusan HR</h3>
            {keputusanTinjauan && <p className="mt-2 text-sm text-slate-600">Keputusan terakhir: <strong>{keputusanTinjauan}</strong></p>}
            {catatanTinjauan && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{catatanTinjauan}</p>}
            {!keputusanTinjauan && <p className="mt-2 text-sm text-slate-500">Belum ada tinjauan HR untuk lamaran ini.</p>}
            {canReview && idLamaran && (
              <form className="mt-4 grid gap-3" onSubmit={simpanTinjauan}>
                <label className="grid gap-1.5 text-xs font-semibold text-slate-600">
                  Keputusan
                  <select
                    className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700"
                    disabled={isSaving}
                    defaultValue={keputusanTinjauan === "DITERIMA" || keputusanTinjauan === "DITOLAK"
                      ? keputusanTinjauan
                      : "DITINJAU_ULANG"}
                    name="keputusan"
                  >
                    <option value="DITINJAU_ULANG">Perlu ditinjau ulang</option>
                    <option value="DITERIMA">Diterima oleh HR</option>
                    <option value="DITOLAK">Ditolak oleh HR</option>
                  </select>
                </label>
                <label className="grid gap-1.5 text-xs font-semibold text-slate-600">
                  Catatan HR
                  <textarea
                    className="min-h-24 rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-700"
                    maxLength={4000}
                    name="catatan"
                    placeholder="Catatan tinjauan (opsional)"
                    defaultValue={catatanTinjauan ?? ""}
                  />
                </label>
                {saveError && <p className="text-sm text-rose-700" role="alert">{saveError}</p>}
                <button className="h-10 justify-self-start rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50" disabled={isSaving} type="submit">
                  {isSaving ? "Menyimpan..." : "Simpan tinjauan HR"}
                </button>
              </form>
            )}
            {!canReview && <p className="mt-2 text-xs text-slate-500">Akun Anda tidak memiliki izin untuk mengubah tinjauan HR.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
