"use client";

import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { useAppData, type Applicant } from "../../../components/AppProvider";
import ApplicantAvatar from "../../../components/ApplicantAvatar";
import EvaluationDetailModal from "../../../components/EvaluationDetailModal";
import { amankanNilaiCsv } from "../../../utilitas/ekspor-csv";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const labelStatus: Record<string, string> = {
  MENUNGGU: "Menunggu",
  SEDANG_DIPROSES: "Sedang diproses",
  MENUNGGU_TINJAUAN_HR: "Menunggu tinjauan HR",
  DIJADWALKAN_WAWANCARA: "Wawancara dijadwalkan",
  DITERIMA: "Diterima oleh HR",
  DITOLAK: "Ditolak oleh HR",
  DITINJAU_ULANG: "Perlu ditinjau ulang",
  BERHASIL: "Berhasil",
  GAGAL: "Gagal",
  SEDANG_BERJALAN: "Sedang berjalan",
  PERCOBAAN_ULANG: "Percobaan ulang",
  DIBATALKAN: "Dibatalkan",
};

function terjemahkanStatus(nilai: string | null, fallback: string) {
  if (!nilai) return fallback;
  return labelStatus[nilai] ?? nilai;
}

export default function RingkasanClient({ canExport, canReview }: { canExport: boolean; canReview: boolean }) {
  const { applicants, isLoading, error, refreshApplicants } = useAppData();
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState("Semua posisi");
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);
  const positions = useMemo(() => Array.from(new Set(applicants.map((applicant) => applicant.role))).sort(), [applicants]);
  const filtered = useMemo(() => applicants.filter((applicant) => {
    const matchesQuery = `${applicant.name} ${applicant.email} ${applicant.role}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesPosition = position === "Semua posisi" || applicant.role === position;
    return matchesQuery && matchesPosition;
  }), [applicants, position, query]);

  async function handleSaveReview(keputusan: "DITERIMA" | "DITOLAK" | "DITINJAU_ULANG", catatan: string) {
    if (!selectedApplicant) return;
    const response = await fetch("/api/tinjauan-hr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idLamaran: selectedApplicant.applicationId,
        keputusan,
        catatan,
      }),
    });
    const data: unknown = await response.json();
    if (!response.ok) {
      const pesan = isRecord(data) && typeof data.error === "string" ? data.error : "Tinjauan HR tidak dapat disimpan.";
      throw new Error(pesan);
    }
    await refreshApplicants();
    setSelectedApplicant(null);
  }

  function handleExportCSV() {
    const headers = ["Nama", "Email", "Posisi", "Dokumen", "Status Lamaran", "Status Automasi", "Ringkasan AI", "Bukti Kualifikasi", "Aspek untuk Diverifikasi", "Informasi Belum Tersedia", "Pertanyaan Wawancara", "Keputusan HR", "Catatan HR", "Dikirim Pada"];
    const rows = filtered.map((applicant) => [
      applicant.name,
      applicant.email,
      applicant.role,
      applicant.fileName,
      applicant.applicationStatus,
      applicant.automationStatus ?? "",
      applicant.summary,
      applicant.strengths.join(" | "),
      applicant.risks.join(" | "),
      applicant.missingInformation.join(" | "),
      applicant.interviewQuestions.join(" | "),
      applicant.reviewDecision ?? "",
      applicant.reviewNote ?? "",
      applicant.addedAt,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(amankanNilaiCsv).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "seleva-ringkasan-lamaran.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Data PostgreSQL</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Lamaran dan Hasil Evaluasi</h1><p className="mt-2 text-sm text-slate-500">Tinjau bukti kualifikasi; keputusan akhir dilakukan HR yang berwenang.</p></div><div className="flex flex-wrap items-center gap-3"><div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-500"><strong className="text-slate-800">{filtered.length}</strong> dari {applicants.length} lamaran</div>{canExport && <button className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50" disabled={!filtered.length || isLoading} onClick={handleExportCSV} type="button"><Download size={16} />Ekspor CSV</button>}</div></header>
      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{error}</p>}
      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-end">
        <label className="grid min-w-48 flex-1 gap-1.5 text-xs font-semibold text-slate-600">Cari pelamar<span className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100"><Search className="shrink-0 text-slate-400" size={16} /><input className="w-full min-w-0 border-0 bg-transparent text-sm font-normal text-slate-700 outline-none" onChange={(event) => setQuery(event.target.value)} placeholder="Nama, email, atau posisi" value={query} /></span></label>
        <label className="grid min-w-48 gap-1.5 text-xs font-semibold text-slate-600">Posisi<select className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" onChange={(event) => setPosition(event.target.value)} value={position}><option>Semua posisi</option>{positions.map((item) => <option key={item}>{item}</option>)}</select></label>
        <button className="h-11 rounded-xl px-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40" disabled={!query && position === "Semua posisi"} onClick={() => { setQuery(""); setPosition("Semua posisi"); }} type="button">Reset filter</button>
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-4">Pelamar</th><th className="px-5 py-4">Posisi dan dokumen</th><th className="px-5 py-4">Status lamaran</th><th className="px-5 py-4">Status automasi</th><th className="px-5 py-4">Tinjauan HR</th><th className="px-5 py-4">Detail</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{filtered.map((applicant) => <tr className="transition hover:bg-slate-50/70" key={applicant.id}><td className="px-5 py-4"><div className="flex items-center gap-3"><ApplicantAvatar name={applicant.name} /><span><p className="font-semibold text-slate-800">{applicant.name}</p><p className="mt-1 text-xs text-slate-400">{applicant.email}</p></span></div></td><td className="px-5 py-4 text-slate-600">{applicant.role}<span className="mt-1 block text-xs text-slate-400">{applicant.fileName}</span></td><td className="px-5 py-4 text-slate-600">{terjemahkanStatus(applicant.applicationStatus, "Menunggu")}</td><td className="px-5 py-4 text-slate-600">{terjemahkanStatus(applicant.automationStatus, "Belum dijalankan")}</td><td className="px-5 py-4 text-slate-600">{terjemahkanStatus(applicant.reviewDecision, "Belum ditinjau")}</td><td className="px-5 py-4"><button className="whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50" onClick={() => setSelectedApplicant(applicant)} type="button">Lihat bukti dan tinjau</button></td></tr>)}</tbody>
          </table>
          {isLoading && <p className="px-5 py-14 text-center text-sm text-slate-500">Memuat lamaran dari PostgreSQL...</p>}
          {!isLoading && !filtered.length && !error && <div className="px-5 py-14 text-center"><Search className="mx-auto text-slate-300" size={24} /><p className="mt-3 text-sm font-semibold text-slate-700">Belum ada lamaran tersimpan</p><p className="mt-1 text-xs text-slate-400">Lamaran yang dikirim akan muncul setelah tersimpan.</p></div>}
        </div>
      </section>
      <EvaluationDetailModal
        key={selectedApplicant?.applicationId ?? "tanpa-lamaran"}
        dataApplicant={selectedApplicant ? {
          nama: selectedApplicant.name,
          posisi: selectedApplicant.role,
          ringkasan_ai: selectedApplicant.summary,
          kelebihan: selectedApplicant.strengths,
          kekurangan: selectedApplicant.risks,
          informasiBelumTersedia: selectedApplicant.missingInformation,
          pertanyaanWawancara: selectedApplicant.interviewQuestions,
          evaluasi_lengkap: selectedApplicant.fitReason,
        } : {
          nama: "",
          posisi: "",
          ringkasan_ai: "",
          kelebihan: [],
          kekurangan: [],
          informasiBelumTersedia: [],
          pertanyaanWawancara: [],
          evaluasi_lengkap: "",
        }}
        idLamaran={selectedApplicant?.applicationId ?? null}
        canReview={canReview}
        keputusanTinjauan={selectedApplicant?.reviewDecision ?? null}
        catatanTinjauan={selectedApplicant?.reviewNote ?? null}
        isOpen={selectedApplicant !== null}
        onClose={() => setSelectedApplicant(null)}
        onSaveReview={handleSaveReview}
      />
    </div>
  );
}
