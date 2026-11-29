"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type ObjekJson = Record<string, unknown>;

export type Applicant = {
  id: string;
  applicationId: string;
  name: string;
  email: string;
  role: string;
  fileName: string;
  summary: string;
  strengths: string[];
  risks: string[];
  missingInformation: string[];
  interviewQuestions: string[];
  fitReason: string;
  addedAt: string;
  applicationStatus: string;
  evaluationStatus: string | null;
  automationStatus: string | null;
  reviewDecision: string | null;
  reviewNote: string | null;
};

export type AutomationRun = {
  id: string;
  idLamaran: string | null;
  namaAlurKerja: string;
  idKorelasi: string;
  idEksekusiN8n: string | null;
  kunciIdempotensi: string;
  status: string;
  jumlahPercobaan: number;
  ringkasanKesalahan: string | null;
  dimulaiPada: string | null;
  selesaiPada: string | null;
  durasiMilidetik: number | null;
};

export type AutomationSummary = {
  total: number;
  menunggu: number;
  berjalan: number;
  berhasil: number;
  gagal: number;
  percobaanUlang: number;
};

type AppContextValue = {
  applicants: Applicant[];
  automationRuns: AutomationRun[];
  automationSummary: AutomationSummary;
  isLoading: boolean;
  error: string;
  refreshApplicants: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

function isObject(value: unknown): value is ObjekJson {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function stringList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function objectList(value: unknown) {
  return Array.isArray(value) ? value.filter(isObject) : [];
}

function mapAutomationSummary(value: unknown): AutomationSummary {
  if (!isObject(value)) {
    throw new Error("Bentuk ringkasan automasi dari server tidak valid.");
  }
  if (
    typeof value.total !== "number" || !Number.isInteger(value.total) || value.total < 0 ||
    typeof value.menunggu !== "number" || !Number.isInteger(value.menunggu) || value.menunggu < 0 ||
    typeof value.berjalan !== "number" || !Number.isInteger(value.berjalan) || value.berjalan < 0 ||
    typeof value.berhasil !== "number" || !Number.isInteger(value.berhasil) || value.berhasil < 0 ||
    typeof value.gagal !== "number" || !Number.isInteger(value.gagal) || value.gagal < 0 ||
    typeof value.percobaanUlang !== "number" || !Number.isInteger(value.percobaanUlang) || value.percobaanUlang < 0
  ) {
    throw new Error("Nilai ringkasan automasi dari server tidak valid.");
  }
  return {
    total: value.total,
    menunggu: value.menunggu,
    berjalan: value.berjalan,
    berhasil: value.berhasil,
    gagal: value.gagal,
    percobaanUlang: value.percobaanUlang,
  };
}

function mapLamaran(value: ObjekJson, statusAutomasi: Map<string, string>): Applicant | null {
  if (
    typeof value.id !== "string" ||
    !isObject(value.pelamar) ||
    !isObject(value.posisi) ||
    typeof value.dikirimPada !== "string" ||
    typeof value.status !== "string"
  ) {
    return null;
  }
  const evaluasi = objectList(value.evaluasi)[0];
  const dokumen = objectList(value.dokumen)[0];
  const tinjauan = objectList(value.tinjauan)[0];
  const bukti = evaluasi && isObject(evaluasi.buktiKualifikasi) ? evaluasi.buktiKualifikasi : {};
  const tanggal = new Date(value.dikirimPada);

  return {
    id: value.id,
    applicationId: value.id,
    name: stringValue(value.pelamar.nama, "Nama belum tersedia"),
    email: stringValue(value.pelamar.alamatEmail, "Alamat email belum tersedia"),
    role: stringValue(value.posisi.nama, "Posisi belum tersedia"),
    fileName: dokumen ? stringValue(dokumen.namaAsli, "Nama dokumen tidak tersedia") : "Dokumen CV belum tersedia",
    summary: evaluasi ? stringValue(evaluasi.ringkasan, "Ringkasan belum tersedia") : "Evaluasi belum tersedia.",
    strengths: stringList(bukti.kelebihan),
    risks: stringList(bukti.aspekUntukDiverifikasi),
    missingInformation: stringList(evaluasi?.informasiBelumTersedia),
    interviewQuestions: stringList(evaluasi?.pertanyaanWawancara),
    fitReason: evaluasi ? stringValue(evaluasi.evaluasiLengkap, stringValue(evaluasi.ringkasan, "")) : "",
    addedAt: Number.isNaN(tanggal.valueOf())
      ? "Waktu tidak tersedia"
      : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(tanggal),
    applicationStatus: value.status,
    evaluationStatus: evaluasi && typeof evaluasi.status === "string" ? evaluasi.status : null,
    automationStatus: statusAutomasi.get(value.id) ?? null,
    reviewDecision: tinjauan && typeof tinjauan.keputusan === "string" ? tinjauan.keputusan : null,
    reviewNote: tinjauan ? stringValue(tinjauan.catatan, "") : null,
  };
}

async function bacaJson(respons: Response) {
  const data: unknown = await respons.json();
  if (!respons.ok) {
    const pesan = isObject(data) && typeof data.error === "string" ? data.error : "Data lamaran tidak dapat dimuat.";
    throw new Error(pesan);
  }
  return data;
}

async function ambilDataWorkspace() {
  const [responsLamaran, responsAutomasi] = await Promise.all([
    fetch("/api/lamaran?halaman=1&batas=100", { cache: "no-store" }),
    fetch("/api/automasi/riwayat?halaman=1&batas=100", { cache: "no-store" }),
  ]);
  const [dataLamaran, dataAutomasi] = await Promise.all([
    bacaJson(responsLamaran),
    bacaJson(responsAutomasi),
  ]);
  if (!isObject(dataLamaran) || !Array.isArray(dataLamaran.lamaran) ||
      !isObject(dataAutomasi) || !Array.isArray(dataAutomasi.riwayat)) {
    throw new Error("Bentuk data lamaran dari server tidak valid.");
  }
  const automationSummary = mapAutomationSummary(dataAutomasi.statistik);

  const statusAutomasi = new Map<string, string>();
  const automationRuns = objectList(dataAutomasi.riwayat).flatMap((riwayat): AutomationRun[] => {
    if (
      typeof riwayat.id !== "string" ||
      typeof riwayat.namaAlurKerja !== "string" ||
      typeof riwayat.idKorelasi !== "string" ||
      typeof riwayat.kunciIdempotensi !== "string" ||
      typeof riwayat.status !== "string" ||
      typeof riwayat.jumlahPercobaan !== "number"
    ) return [];
    return [{
      id: riwayat.id,
      idLamaran: typeof riwayat.idLamaran === "string" ? riwayat.idLamaran : null,
      namaAlurKerja: riwayat.namaAlurKerja,
      idKorelasi: riwayat.idKorelasi,
      idEksekusiN8n: typeof riwayat.idEksekusiN8n === "string" ? riwayat.idEksekusiN8n : null,
      kunciIdempotensi: riwayat.kunciIdempotensi,
      status: riwayat.status,
      jumlahPercobaan: riwayat.jumlahPercobaan,
      ringkasanKesalahan: typeof riwayat.ringkasanKesalahan === "string" ? riwayat.ringkasanKesalahan : null,
      dimulaiPada: typeof riwayat.dimulaiPada === "string" ? riwayat.dimulaiPada : null,
      selesaiPada: typeof riwayat.selesaiPada === "string" ? riwayat.selesaiPada : null,
      durasiMilidetik: typeof riwayat.durasiMilidetik === "number" ? riwayat.durasiMilidetik : null,
    }];
  });
  for (const riwayat of objectList(dataAutomasi.riwayat)) {
    if (typeof riwayat.idLamaran === "string" && typeof riwayat.status === "string" &&
        !statusAutomasi.has(riwayat.idLamaran)) {
      statusAutomasi.set(riwayat.idLamaran, riwayat.status);
    }
  }
  return {
    applicants: objectList(dataLamaran.lamaran)
      .map((lamaran) => mapLamaran(lamaran, statusAutomasi))
      .filter((lamaran): lamaran is Applicant => lamaran !== null),
    automationRuns,
    automationSummary,
  };
}

export function AppProvider({ children, canViewSummary }: { children: ReactNode; canViewSummary: boolean }) {
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [automationRuns, setAutomationRuns] = useState<AutomationRun[]>([]);
  const [automationSummary, setAutomationSummary] = useState<AutomationSummary>({
    total: 0,
    menunggu: 0,
    berjalan: 0,
    berhasil: 0,
    gagal: 0,
    percobaanUlang: 0,
  });
  const [isLoading, setIsLoading] = useState(canViewSummary);
  const [error, setError] = useState("");

  const refreshApplicants = useCallback(async () => {
    if (!canViewSummary) {
      return;
    }

    try {
      const data = await ambilDataWorkspace();
      setApplicants(data.applicants);
      setAutomationRuns(data.automationRuns);
      setAutomationSummary(data.automationSummary);
      setError("");
    } catch (kesalahan) {
      const pesan = kesalahan instanceof Error ? kesalahan.message : "Data lamaran tidak dapat dimuat.";
      setError(pesan);
      throw kesalahan;
    } finally {
      setIsLoading(false);
    }
  }, [canViewSummary]);

  useEffect(() => {
    if (!canViewSummary) return;
    let dibatalkan = false;
    void ambilDataWorkspace().then((data) => {
      if (!dibatalkan) {
        setApplicants(data.applicants);
        setAutomationRuns(data.automationRuns);
        setAutomationSummary(data.automationSummary);
        setError("");
      }
    }).catch((kesalahan: unknown) => {
      if (!dibatalkan) {
        setError(kesalahan instanceof Error ? kesalahan.message : "Data lamaran tidak dapat dimuat.");
      }
    }).finally(() => {
      if (!dibatalkan) setIsLoading(false);
    });
    return () => {
      dibatalkan = true;
    };
  }, [canViewSummary]);

  const value = useMemo<AppContextValue>(() => ({
    applicants,
    automationRuns,
    automationSummary,
    isLoading,
    error,
    refreshApplicants,
  }), [applicants, automationRuns, automationSummary, error, isLoading, refreshApplicants]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppData hanya dapat digunakan di dalam AppProvider.");
  return context;
}
