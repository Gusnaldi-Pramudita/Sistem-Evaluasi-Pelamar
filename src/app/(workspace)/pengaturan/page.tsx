import { requirePermission } from "../../../lib/auth";

export default async function PengaturanPage() {
  await requirePermission("settings:view");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Workspace</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Pengaturan</h1>
      </header>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm leading-6 text-slate-600">Fitur sedang dikembangkan.</p>
      </section>
    </div>
  );
}
