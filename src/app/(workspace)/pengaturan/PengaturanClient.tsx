"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BriefcaseBusiness, CheckCircle2, Cpu, Database, LoaderCircle, Plus, Webhook } from "lucide-react";

type PosisiPekerjaan = {
  id: string;
  nama: string;
  uraian: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function PengaturanClient({
  canManagePositions,
  aiTerkonfigurasi,
  webhookTerkonfigurasi,
}: {
  canManagePositions: boolean;
  aiTerkonfigurasi: boolean;
  webhookTerkonfigurasi: boolean;
}) {
  const [posisiList, setPosisiList] = useState<PosisiPekerjaan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [nama, setNama] = useState("");
  const [uraian, setUraian] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [basisDataTerhubung, setBasisDataTerhubung] = useState<boolean | null>(null);

  const ambilDataPengaturan = useCallback(async (signal?: AbortSignal) => {
    const [resPosisi, resKesehatan] = await Promise.all([
      fetch("/api/posisi-pekerjaan", { cache: "no-store", signal }),
      fetch("/api/kesehatan", { cache: "no-store", signal }),
    ]);
    const dataPosisi: unknown = await resPosisi.json();
    if (!resPosisi.ok || !isRecord(dataPosisi) || !Array.isArray(dataPosisi.posisi)) {
      const pesan = isRecord(dataPosisi) && typeof dataPosisi.error === "string"
        ? dataPosisi.error
        : "Daftar posisi tidak dapat dimuat.";
      throw new Error(pesan);
    }
    return {
      posisi: dataPosisi.posisi.filter((item): item is PosisiPekerjaan =>
        isRecord(item) && typeof item.id === "string" && typeof item.nama === "string" && typeof item.uraian === "string",
      ),
      basisDataTerhubung: resKesehatan.ok,
    };
  }, []);

  const muatData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const hasil = await ambilDataPengaturan();
      setPosisiList(hasil.posisi);
      setBasisDataTerhubung(hasil.basisDataTerhubung);
    } catch (kesalahan) {
      setError(kesalahan instanceof Error ? kesalahan.message : "Pengaturan tidak dapat dimuat.");
    } finally {
      setIsLoading(false);
    }
  }, [ambilDataPengaturan]);

  useEffect(() => {
    const controller = new AbortController();
    void ambilDataPengaturan(controller.signal)
      .then((hasil) => {
        if (controller.signal.aborted) return;
        setPosisiList(hasil.posisi);
        setBasisDataTerhubung(hasil.basisDataTerhubung);
        setError("");
      })
      .catch((kesalahan) => {
        if (!controller.signal.aborted) {
          setError(kesalahan instanceof Error ? kesalahan.message : "Pengaturan tidak dapat dimuat.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [ambilDataPengaturan]);

  async function tambahPosisi(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      const respons = await fetch("/api/posisi-pekerjaan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: nama.trim(), uraian: uraian.trim() }),
      });
      const data: unknown = await respons.json();
      if (!respons.ok) {
        const pesan = isRecord(data) && typeof data.error === "string"
          ? data.error
          : "Posisi pekerjaan tidak dapat disimpan.";
        throw new Error(pesan);
      }
      setNama("");
      setUraian("");
      setSuccess("Posisi pekerjaan baru berhasil disimpan ke PostgreSQL.");
      await muatData();
    } catch (kesalahan) {
      setError(kesalahan instanceof Error ? kesalahan.message : "Posisi pekerjaan tidak dapat disimpan.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Workspace</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Pengaturan Sistem dan Posisi</h1>
        <p className="mt-2 text-sm text-slate-500">Kelola posisi pekerjaan yang tersedia pada formulir evaluasi serta pantau kesiapan integrasi server.</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Basis data</p>
            <Database className="text-indigo-600" size={18} />
          </div>
          <p className="mt-3 text-base font-bold text-slate-900">
            {basisDataTerhubung === null ? "Memeriksa..." : basisDataTerhubung ? "PostgreSQL terhubung" : "Tidak terhubung"}
          </p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Automasi n8n</p>
            <Webhook className="text-indigo-600" size={18} />
          </div>
          <p className="mt-3 text-base font-bold text-slate-900">
            {webhookTerkonfigurasi ? "Webhook terkonfigurasi" : "Belum dikonfigurasi"}
          </p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Layanan AI</p>
            <Cpu className="text-indigo-600" size={18} />
          </div>
          <p className="mt-3 text-base font-bold text-slate-900">
            {aiTerkonfigurasi ? "Provider AI siap" : "Menunggu konfigurasi .env"}
          </p>
        </article>
      </section>

      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{error}</p>}
      {success && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{success}</p>}

      {canManagePositions && (
        <form className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" onSubmit={tambahPosisi}>
          <div className="flex items-center gap-2">
            <Plus className="text-indigo-600" size={18} />
            <h2 className="text-base font-bold text-slate-900">Tambah posisi pekerjaan</h2>
          </div>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Nama posisi
            <input
              className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              maxLength={120}
              onChange={(event) => setNama(event.target.value)}
              placeholder="Contoh: Backend Engineer Node.js"
              required
              value={nama}
            />
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
            Persyaratan dan uraian pekerjaan
            <textarea
              className="min-h-28 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              maxLength={10000}
              onChange={(event) => setUraian(event.target.value)}
              placeholder="Tuliskan kualifikasi wajib, pengalaman, keterampilan teknis, dan ruang lingkup pekerjaan."
              required
              value={uraian}
            />
          </label>
          <button
            className="inline-flex h-11 items-center gap-2 justify-self-start rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            disabled={isSaving}
            type="submit"
          >
            {isSaving ? <LoaderCircle className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
            Simpan posisi
          </button>
        </form>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BriefcaseBusiness className="text-indigo-600" size={18} />
            <h2 className="text-base font-bold text-slate-900">Daftar posisi pekerjaan aktif</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{posisiList.length} posisi</span>
        </div>
        <div className="mt-4 space-y-3">
          {isLoading && <p className="py-6 text-sm text-slate-500">Memuat posisi pekerjaan dari PostgreSQL...</p>}
          {!isLoading && !posisiList.length && (
            <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">Belum ada posisi pekerjaan aktif yang tersimpan.</p>
          )}
          {posisiList.map((item) => (
            <article className="rounded-xl border border-slate-100 p-4" key={item.id}>
              <h3 className="text-sm font-bold text-slate-900">{item.nama}</h3>
              <p className="mt-1.5 whitespace-pre-line text-xs leading-5 text-slate-600">{item.uraian}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
