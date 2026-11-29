"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function ChangePasswordForm({ username }: { username: string }) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi password baru tidak cocok.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const body = await response.json() as { error?: string; redirectTo?: string };
      if (!response.ok) throw new Error(body.error ?? "Password tidak dapat diganti.");
      router.replace(body.redirectTo ?? "/dashboard");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Password tidak dapat diganti.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-5">
      <form className="w-full max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" onSubmit={submit}>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Seleva · Keamanan akun</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Ganti password</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Akun @{username} perlu mengganti password awal sebelum masuk ke workspace.</p>
        </div>
        <label className="grid gap-2 text-sm font-semibold text-slate-700">Password saat ini<input autoComplete="current-password" className="h-11 rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" onChange={(event) => setCurrentPassword(event.target.value)} required type="password" value={currentPassword} /></label>
        <label className="grid gap-2 text-sm font-semibold text-slate-700">Password baru<input autoComplete="new-password" className="h-11 rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" maxLength={128} onChange={(event) => setNewPassword(event.target.value)} required type="password" value={newPassword} /></label>
        <label className="grid gap-2 text-sm font-semibold text-slate-700">Ulangi password baru<input autoComplete="new-password" className="h-11 rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" maxLength={128} onChange={(event) => setConfirmPassword(event.target.value)} required type="password" value={confirmPassword} /></label>
        {error && <p className="text-sm text-rose-700" role="alert">{error}</p>}
        <button className="h-11 w-full rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50" disabled={isSaving} type="submit">{isSaving ? "Menyimpan..." : "Simpan password baru"}</button>
      </form>
    </main>
  );
}
