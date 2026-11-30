import { ShieldCheck, Workflow, FileText, UserCheck } from "lucide-react";
import { requirePermission } from "../../../lib/auth";

export default async function BantuanPage() {
  await requirePermission("help:view");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Workspace</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Panduan Penggunaan Seleva</h1>
        <p className="mt-2 text-sm text-slate-500">Alur evaluasi lamaran berbasis AI yang transparan dan tetap berada di bawah keputusan HR.</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="text-indigo-600" size={18} />
            1. Siapkan posisi dan unggah CV
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Buka menu <strong>Evaluasi CV</strong>, pastikan posisi pekerjaan beserta persyaratannya tersedia, lalu pilih berkas PDF maksimal 4 MB. Data pelamar dapat diisi secara opsional sebelum pengiriman.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Workflow className="text-indigo-600" size={18} />
            2. Pemrosesan automasi n8n
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Sistem menyimpan lamaran dan dokumen ke penyimpanan privat, lalu memicu workflow n8n untuk mengekstrak teks PDF dan menjalankan analisis kualifikasi AI secara terstruktur.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="text-indigo-600" size={18} />
            3. Prinsip keamanan &amp; keadilan AI
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            CV diperlakukan sebagai data tidak tepercaya untuk mencegah prompt injection. AI hanya mengekstrak fakta eksplisit, aspek yang perlu diverifikasi, dan pertanyaan wawancara—tanpa skor atau peringkat otomatis.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <UserCheck className="text-indigo-600" size={18} />
            4. Tinjauan akhir oleh HR
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Buka menu <strong>Ringkasan Hasil</strong> lalu klik <em>Lihat bukti dan tinjau</em> untuk memeriksa hasil dan menyimpan keputusan HR (<em>Perlu ditinjau ulang</em>, <em>Diterima</em>, atau <em>Ditolak</em>).
          </p>
        </article>
      </section>
    </div>
  );
}
