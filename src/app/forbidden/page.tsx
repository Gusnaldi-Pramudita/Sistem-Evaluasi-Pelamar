import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-5">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-600">Akses terbatas</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Izin tidak tersedia</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Akun Anda tidak memiliki izin untuk membuka halaman ini. Hubungi Super Admin jika akses perlu diubah.</p>
        <Link className="mt-6 inline-flex h-10 items-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700" href="/dashboard">Kembali ke dashboard</Link>
      </section>
    </main>
  );
}
