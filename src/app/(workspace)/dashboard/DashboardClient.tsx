"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Cpu,
  Database,
  FileCheck2,
  RotateCcw,
  UsersRound,
} from "lucide-react";
import { useAppData } from "../../../components/AppProvider";
import ApplicantAvatar from "../../../components/ApplicantAvatar";

type StatistikDashboard = {
  jumlahPelamar: number;
  jumlahPosisiAktif: number;
  jumlahLamaran: number;
  jumlahEvaluasi: number;
  evaluasiDiproses: number;
  menungguTinjauanHr: number;
  automasiBerhasil: number;
  automasiGagal: number;
};

type StatusSistem = {
  basisDataTerhubung: boolean;
  webhookTerkonfigurasi: boolean;
  aiTerkonfigurasi: boolean;
};

const labelStatus: Record<string, string> = {
  MENUNGGU: "Menunggu",
  SEDANG_DIPROSES: "Sedang diproses",
  MENUNGGU_TINJAUAN_HR: "Menunggu tinjauan HR",
  DIJADWALKAN_WAWANCARA: "Wawancara dijadwalkan",
  DITERIMA: "Diputuskan: diterima oleh HR",
  DITOLAK: "Diputuskan: ditolak oleh HR",
  BERHASIL: "Berhasil",
  GAGAL: "Gagal",
  SEDANG_BERJALAN: "Sedang berjalan",
  PERCOBAAN_ULANG: "Percobaan ulang",
  DIBATALKAN: "Dibatalkan",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function DashboardClient({
  canEvaluate,
  canViewAutomations,
}: {
  canEvaluate: boolean;
  canViewAutomations: boolean;
}) {
  const { applicants, automationRuns, automationSummary, isLoading, error, refreshApplicants } = useAppData();
  const [kesalahanPercobaanUlang, setKesalahanPercobaanUlang] = useState("");
  const [sedangMencobaUlang, setSedangMencobaUlang] = useState<string | null>(null);
  const [statistik, setStatistik] = useState<StatistikDashboard | null>(null);
  const [statusSistem, setStatusSistem] = useState<StatusSistem | null>(null);

  const ambilStatistik = useCallback(async () => {
    try {
      const respons = await fetch("/api/statistik-dashboard", { cache: "no-store" });
      if (!respons.ok) return null;
      const data: unknown = await respons.json();
      if (isRecord(data) && isRecord(data.statistik) && isRecord(data.sistem)) {
        return {
          statistik: {
            jumlahPelamar: Number(data.statistik.jumlahPelamar ?? 0),
            jumlahPosisiAktif: Number(data.statistik.jumlahPosisiAktif ?? 0),
            jumlahLamaran: Number(data.statistik.jumlahLamaran ?? 0),
            jumlahEvaluasi: Number(data.statistik.jumlahEvaluasi ?? 0),
            evaluasiDiproses: Number(data.statistik.evaluasiDiproses ?? 0),
            menungguTinjauanHr: Number(data.statistik.menungguTinjauanHr ?? 0),
            automasiBerhasil: Number(data.statistik.automasiBerhasil ?? 0),
            automasiGagal: Number(data.statistik.automasiGagal ?? 0),
          },
          statusSistem: {
            basisDataTerhubung: Boolean(data.sistem.basisDataTerhubung),
            webhookTerkonfigurasi: Boolean(data.sistem.webhookTerkonfigurasi),
            aiTerkonfigurasi: Boolean(data.sistem.aiTerkonfigurasi),
          },
        };
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const muatStatistik = useCallback(async () => {
    const hasil = await ambilStatistik();
    if (hasil) {
      setStatistik(hasil.statistik);
      setStatusSistem(hasil.statusSistem);
    }
  }, [ambilStatistik]);

  useEffect(() => {
    let dibatalkan = false;
    void ambilStatistik().then((hasil) => {
      if (!dibatalkan && hasil) {
        setStatistik(hasil.statistik);
        setStatusSistem(hasil.statusSistem);
      }
    });
    return () => {
      dibatalkan = true;
    };
  }, [ambilStatistik, applicants.length, automationSummary.total]);

  const metrics = [
    {
      title: "Jumlah pelamar",
      value: statistik?.jumlahPelamar ?? applicants.length,
      icon: UsersRound,
      detail: "Pelamar tersimpan di PostgreSQL",
      tone: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Posisi pekerjaan aktif",
      value: statistik?.jumlahPosisiAktif ?? 0,
      icon: BriefcaseBusiness,
      detail: "Posisi siap menerima lamaran",
      tone: "bg-sky-50 text-sky-600",
    },
    {
      title: "Jumlah lamaran",
      value: statistik?.jumlahLamaran ?? applicants.length,
      icon: FileCheck2,
      detail: `${statistik?.evaluasiDiproses ?? 0} sedang diproses`,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Menunggu tinjauan HR",
      value: statistik?.menungguTinjauanHr ?? applicants.filter((item) => item.applicationStatus === "MENUNGGU_TINJAUAN_HR").length,
      icon: CheckCircle2,
      detail: `${statistik?.jumlahEvaluasi ?? 0} hasil evaluasi tersedia`,
      tone: "bg-violet-50 text-violet-600",
    },
  ];

  async function cobaUlang(id: string, idLamaran: string, kunciIdempotensi: string) {
    setSedangMencobaUlang(id);
    setKesalahanPercobaanUlang("");
    try {
      const respons = await fetch("/api/automasi/ulangi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idLamaran, kunciIdempotensi }),
      });
      const data: unknown = await respons.json();
      if (!respons.ok) {
        const pesan = typeof data === "object" && data !== null &&
          "error" in data && typeof data.error === "string"
          ? data.error
          : "Percobaan ulang automasi tidak dapat dimulai.";
        throw new Error(pesan);
      }
      await Promise.all([refreshApplicants(), muatStatistik()]);
    } catch (kesalahan) {
      setKesalahanPercobaanUlang(
        kesalahan instanceof Error ? kesalahan.message : "Percobaan ulang automasi tidak dapat dimulai.",
      );
      await Promise.all([
        refreshApplicants().catch(() => undefined),
        muatStatistik(),
      ]);
    } finally {
      setSedangMencobaUlang(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section className="flex flex-col justify-between gap-5 rounded-2xl bg-gradient-to-r from-slate-950 to-indigo-950 p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-300">Dashboard rekrutmen</p><h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Selamat datang di Seleva</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Tinjau lamaran, bukti kualifikasi, dan tindak lanjut HR.</p></div>
        {canEvaluate && <Link className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-indigo-800 transition hover:bg-indigo-50" href="/evaluasi">Evaluasi CV <ArrowRight size={16} /></Link>}
      </section>

      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">Analisis AI hanya menyajikan informasi pendukung dari dokumen. Sistem tidak memberi peringkat atau keputusan seleksi; keputusan akhir wajib dilakukan HR yang berwenang.</p>

      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{error}</p>}

      <section aria-label="Ringkasan metrik" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ title, value, icon: Icon, detail, tone }) => <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={title}><div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-slate-500">{title}</p><span className={`grid size-10 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span></div><p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{isLoading && !statistik ? "…" : value}</p><p className="mt-1 text-xs text-slate-400">{detail}</p></article>)}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Lamaran terbaru</p><h2 className="mt-1 text-lg font-bold text-slate-900">Status dan tindak lanjut</h2></div><Link className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-800" href="/ringkasan">Lihat semua <ArrowRight size={15} /></Link></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400"><th className="pb-3 pr-4 font-semibold">Pelamar</th><th className="pb-3 pr-4 font-semibold">Posisi</th><th className="pb-3 pr-4 font-semibold">Status lamaran</th><th className="pb-3 font-semibold">Automasi</th></tr></thead>
              <tbody>{applicants.slice(0, 5).map((applicant) => <tr className="border-b border-slate-50 last:border-0" key={applicant.id}><td className="py-4 pr-4"><div className="flex items-center gap-3"><ApplicantAvatar name={applicant.name} size={34} /><span><p className="font-semibold text-slate-800">{applicant.name}</p><p className="mt-0.5 text-xs text-slate-400">{applicant.email}</p></span></div></td><td className="py-4 pr-4 text-slate-600">{applicant.role}</td><td className="py-4 pr-4 text-slate-600">{labelStatus[applicant.applicationStatus] ?? applicant.applicationStatus}</td><td className="py-4 text-xs text-slate-500">{applicant.automationStatus ? labelStatus[applicant.automationStatus] ?? applicant.automationStatus : "Belum dijalankan"}</td></tr>)}</tbody>
            </table>
            {!isLoading && !applicants.length && !error && <p className="py-10 text-center text-sm text-slate-500">Belum ada lamaran tersimpan.</p>}
          </div>
        </div>
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Status sistem</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">Kesiapan integrasi</h2>
          </div>
          <ul className="space-y-2.5 text-xs">
            <li className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
              <span className="flex items-center gap-2 font-semibold text-slate-700"><Database size={15} className="text-indigo-500" /> Basis data PostgreSQL</span>
              <span className={`rounded-full px-2.5 py-0.5 font-semibold ${statusSistem?.basisDataTerhubung ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{statusSistem?.basisDataTerhubung ? "Terhubung" : "Memeriksa"}</span>
            </li>
            <li className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
              <span className="flex items-center gap-2 font-semibold text-slate-700"><Activity size={15} className="text-indigo-500" /> Webhook automasi n8n</span>
              <span className={`rounded-full px-2.5 py-0.5 font-semibold ${statusSistem?.webhookTerkonfigurasi ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{statusSistem?.webhookTerkonfigurasi ? "Terkonfigurasi" : "Belum diatur"}</span>
            </li>
            <li className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
              <span className="flex items-center gap-2 font-semibold text-slate-700"><Cpu size={15} className="text-indigo-500" /> Layanan AI</span>
              <span className={`rounded-full px-2.5 py-0.5 font-semibold ${statusSistem?.aiTerkonfigurasi ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{statusSistem?.aiTerkonfigurasi ? "Terkonfigurasi" : "Belum dikonfigurasi"}</span>
            </li>
          </ul>
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5"><Clock3 className="mt-0.5 shrink-0 text-indigo-500" size={17} /><p className="text-xs leading-5 text-slate-500">Keputusan akhir selalu berada di tangan HR yang berwenang; seluruh riwayat tersimpan di PostgreSQL.</p></div>
        </div>
      </section>

      {canViewAutomations && (
        <section aria-labelledby="automation-monitor-title" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400"><Activity size={15} /> Pemantauan automasi</p>
              <h2 className="mt-1 text-lg font-bold text-slate-900" id="automation-monitor-title">Eksekusi workflow terbaru</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{automationSummary.total} tercatat</span>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              ["Menunggu", automationSummary.menunggu],
              ["Berjalan", automationSummary.berjalan],
              ["Berhasil", automationSummary.berhasil],
              ["Gagal", automationSummary.gagal],
              ["Percobaan ulang", automationSummary.percobaanUlang],
            ].map(([label, jumlah]) => (
              <div className="rounded-xl bg-slate-50 px-3 py-3" key={label}>
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className="mt-1 text-xl font-bold text-slate-900">{isLoading ? "…" : jumlah}</dd>
              </div>
            ))}
          </dl>

          {kesalahanPercobaanUlang && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">{kesalahanPercobaanUlang}</p>}

          <div className="space-y-3">
            {automationRuns.slice(0, 5).map((eksekusi) => {
              const bolehCobaUlang = eksekusi.status === "GAGAL" &&
                !!eksekusi.idLamaran &&
                eksekusi.jumlahPercobaan < 3 &&
                !!eksekusi.kunciIdempotensi;
              return (
                <article className="min-w-0 rounded-xl border border-slate-100 p-4" key={eksekusi.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-800">{eksekusi.namaAlurKerja}</p>
                      <p className="mt-1 break-all text-xs text-slate-500">
                        Lamaran: {eksekusi.idLamaran ?? "Tidak terkait lamaran"} · Status: {labelStatus[eksekusi.status] ?? eksekusi.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${eksekusi.status === "BERHASIL" ? "bg-emerald-50 text-emerald-700" : eksekusi.status === "GAGAL" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-800"}`}>{labelStatus[eksekusi.status] ?? eksekusi.status}</span>
                      {bolehCobaUlang && <button className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50" disabled={sedangMencobaUlang === eksekusi.id} onClick={() => void cobaUlang(eksekusi.id, eksekusi.idLamaran!, eksekusi.kunciIdempotensi)} type="button"><RotateCcw size={13} />{sedangMencobaUlang === eksekusi.id ? "Memulai..." : "Coba ulang"}</button>}
                    </div>
                  </div>
                  <dl className="mt-3 grid gap-x-4 gap-y-2 text-xs sm:grid-cols-2 xl:grid-cols-4">
                    <div><dt className="text-slate-400">ID eksekusi n8n</dt><dd className="mt-0.5 break-all font-mono text-slate-600">{eksekusi.idEksekusiN8n ?? "Belum tersedia"}</dd></div>
                    <div><dt className="text-slate-400">ID korelasi</dt><dd className="mt-0.5 break-all font-mono text-slate-600">{eksekusi.idKorelasi}</dd></div>
                    <div><dt className="text-slate-400">Durasi</dt><dd className="mt-0.5 text-slate-600">{eksekusi.durasiMilidetik === null ? "Belum selesai" : `${(eksekusi.durasiMilidetik / 1000).toFixed(1)} detik`}</dd></div>
                    <div><dt className="text-slate-400">Percobaan</dt><dd className="mt-0.5 text-slate-600">{eksekusi.jumlahPercobaan} dari 3</dd></div>
                  </dl>
                  {eksekusi.ringkasanKesalahan && <p className="mt-2 text-xs text-rose-700">Kode kegagalan: {eksekusi.ringkasanKesalahan}</p>}
                </article>
              );
            })}
            {!isLoading && !automationRuns.length && <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">Belum ada riwayat eksekusi automasi.</p>}
          </div>
        </section>
      )}
    </div>
  );
}
