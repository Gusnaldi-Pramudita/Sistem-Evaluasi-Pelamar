"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import { Check, ChevronDown, LoaderCircle, Plus, Search, ShieldCheck, UserRound } from "lucide-react";
import { permissions, permissionLabels, rolePermissions, type Permission, type UserRole, type UserView } from "../../../lib/permissions";

type UserDraft = Pick<UserView, "name" | "role" | "permissions" | "active">;

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function PermissionCheckboxes({
  values,
  disabled,
  onChange,
}: {
  values: Permission[];
  disabled: boolean;
  onChange: (permission: Permission, checked: boolean) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {permissions.map((permission) => (
        <label className="flex items-start gap-2 text-xs leading-5 text-slate-600" key={permission}>
          <input
            checked={values.includes(permission)}
            className="mt-1 accent-indigo-600"
            disabled={disabled}
            onChange={(event) => onChange(permission, event.target.checked)}
            type="checkbox"
          />
          {permissionLabels[permission]}
        </label>
      ))}
    </div>
  );
}

export default function UsersClient({ initialUsers }: { initialUsers: UserView[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("HR Evaluator");
  const [newPermissions, setNewPermissions] = useState<Permission[]>([...rolePermissions["HR Evaluator"]]);
  const [drafts, setDrafts] = useState<Record<string, UserDraft>>({});
  const [expandedUser, setExpandedUser] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadUsers = useCallback(async () => {
    setErrorMessage("");
    const response = await fetch("/api/users", { cache: "no-store" });
    const body = await response.json() as { users?: UserView[]; error?: string };
    if (!response.ok || !body.users) throw new Error(body.error ?? "Gagal memuat daftar user.");
    setUsers(body.users);
    setDrafts(Object.fromEntries(body.users.map((user) => [user.id, {
      name: user.name,
      role: user.role,
      permissions: user.permissions,
      active: user.active,
    }])));
  }, []);

  const filteredUsers = useMemo(
    () => users.filter((user) => `${user.name} ${user.username} ${user.role}`.toLowerCase().includes(query.trim().toLowerCase())),
    [query, users],
  );

  async function addUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), name: trimmedName, password, role, permissions: newPermissions }),
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Tidak dapat membuat user.");
      setName("");
      setUsername("");
      setPassword("");
      setRole("HR Evaluator");
      setNewPermissions([...rolePermissions["HR Evaluator"]]);
      setShowForm(false);
      setSuccessMessage("User berhasil dibuat. Password awal perlu diganti saat user login.");
      await loadUsers();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Tidak dapat membuat user.");
    } finally {
      setIsSaving(false);
    }
  }

  function changeDraft(id: string, update: Partial<UserDraft>) {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...update } }));
  }

  function changePermission(values: Permission[], permission: Permission, checked: boolean) {
    return checked ? [...new Set([...values, permission])] : values.filter((value) => value !== permission);
  }

  async function saveUser(userId: string) {
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(drafts[userId]),
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Tidak dapat menyimpan aturan akses.");
      setSuccessMessage("Aturan user berhasil diperbarui.");
      await loadUsers();
      setExpandedUser(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Tidak dapat menyimpan aturan akses.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Workspace</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Manajemen User</h1><p className="mt-2 text-sm text-slate-500">Buat akun dan atur izin akses setiap user.</p></div><button className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-700 sm:self-auto" onClick={() => setShowForm((open) => !open)} type="button"><Plus size={17} />Tambah User</button></header>
      {errorMessage && <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">{errorMessage}</p>}
      {successMessage && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700" role="status">{successMessage}</p>}
      {showForm && <form className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2" onSubmit={addUser}>
        <label className="grid gap-1.5 text-xs font-semibold text-slate-600">Nama<input className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" onChange={(event) => setName(event.target.value)} required value={name} /></label>
        <label className="grid gap-1.5 text-xs font-semibold text-slate-600">Username<input autoComplete="off" className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" maxLength={32} minLength={3} onChange={(event) => setUsername(event.target.value)} required value={username} /></label>
        <label className="grid gap-1.5 text-xs font-semibold text-slate-600">Password awal<input autoComplete="new-password" className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" maxLength={128} onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /><span className="font-normal text-slate-400">User wajib mengganti password saat login pertama.</span></label>
        <label className="grid gap-1.5 text-xs font-semibold text-slate-600">Role<select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" onChange={(event) => { const nextRole = event.target.value as UserRole; setRole(nextRole); setNewPermissions([...rolePermissions[nextRole]]); }} value={role}><option>HR Evaluator</option><option>Viewer</option><option>Super Admin</option></select></label>
        <fieldset className="space-y-3 rounded-xl border border-slate-100 p-4 sm:col-span-2">
          <legend className="px-1 text-xs font-bold text-slate-700">Aturan akses</legend>
          <PermissionCheckboxes disabled={role === "Super Admin"} values={newPermissions} onChange={(permission, checked) => setNewPermissions((current) => changePermission(current, permission, checked))} />
          {role === "Super Admin" && <p className="text-xs text-slate-400">Super Admin selalu memiliki seluruh izin.</p>}
        </fieldset>
        <div className="flex gap-2 sm:col-span-2"><button className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50" disabled={isSaving} type="submit">{isSaving && <LoaderCircle className="animate-spin" size={15} />}Simpan User</button><button className="h-10 rounded-xl px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100" onClick={() => setShowForm(false)} type="button">Batal</button></div>
      </form>}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h2 className="font-bold text-slate-900">Daftar pengguna</h2><p className="mt-1 text-xs text-slate-400">{filteredUsers.length} pengguna terdaftar</p></div><label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-slate-400 sm:w-64"><Search size={16} /><input aria-label="Cari user" className="w-full min-w-0 border-0 bg-transparent text-sm text-slate-700 outline-none" onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama atau username" value={query} /></label></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-4">Pengguna</th><th className="px-5 py-4">Role</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Izin</th><th className="px-5 py-4">Kelola</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{filteredUsers.map((user) => {
              return <tr className="hover:bg-slate-50/70" key={user.id}><td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">{initials(user.name)}</span><span><strong className="block text-slate-800">{user.name}</strong><span className="mt-1 block text-xs text-slate-400">@{user.username}</span>{user.mustChangePassword && <span className="mt-1 block text-[11px] text-amber-700">Menunggu ganti password</span>}</span></div></td><td className="px-5 py-4"><span className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700"><ShieldCheck size={14} />{user.role}</span></td><td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${user.active ? "text-emerald-700" : "text-slate-400"}`}><span className={`size-2 rounded-full ${user.active ? "bg-emerald-500" : "bg-slate-300"}`} />{user.active ? "Aktif" : "Nonaktif"}</span></td><td className="px-5 py-4 text-xs text-slate-500">{user.permissions.length} izin</td><td className="px-5 py-4"><button aria-expanded={expandedUser === user.id} className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50" onClick={() => setExpandedUser((current) => current === user.id ? null : user.id)} type="button">Atur akses<ChevronDown className={`transition ${expandedUser === user.id ? "rotate-180" : ""}`} size={14} /></button></td></tr>;
              return <tr className="hover:bg-slate-50/70" key={user.id}><td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">{initials(user.name)}</span><span><strong className="block text-slate-800">{user.name}</strong><span className="mt-1 block text-xs text-slate-400">@{user.username}</span>{user.mustChangePassword && <span className="mt-1 block text-[11px] text-amber-700">Menunggu ganti password</span>}</span></div></td><td className="px-5 py-4"><span className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700"><ShieldCheck size={14} />{user.role}</span></td><td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${user.active ? "text-emerald-700" : "text-slate-400"}`}><span className={`size-2 rounded-full ${user.active ? "bg-emerald-500" : "bg-slate-300"}`} />{user.active ? "Aktif" : "Nonaktif"}</span></td><td className="px-5 py-4 text-xs text-slate-500">{user.permissions.length} izin</td><td className="px-5 py-4"><button aria-expanded={expandedUser === user.id} className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50" onClick={() => setExpandedUser((current) => current === user.id ? null : user.id)} type="button">Atur akses<ChevronDown className={`transition ${expandedUser === user.id ? "rotate-180" : ""}`} size={14} /></button></td></tr>;
            })}</tbody>
          </table>
          {!filteredUsers.length && <p className="px-5 py-10 text-center text-sm text-slate-500">Tidak ada user yang cocok.</p>}
        </div>
        {expandedUser && drafts[expandedUser] && <div className="space-y-4 border-t border-slate-100 bg-slate-50/60 p-5">
          <h3 className="font-bold text-slate-800">Aturan akses: @{users.find((user) => user.id === expandedUser)?.username}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-slate-600">Nama<input className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700" onChange={(event) => changeDraft(expandedUser, { name: event.target.value })} value={drafts[expandedUser].name} /></label>
            <label className="grid gap-1.5 text-xs font-semibold text-slate-600">Role<select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700" onChange={(event) => { const nextRole = event.target.value as UserRole; changeDraft(expandedUser, { role: nextRole, permissions: [...rolePermissions[nextRole]] }); }} value={drafts[expandedUser].role}><option>HR Evaluator</option><option>Viewer</option><option>Super Admin</option></select></label>
          </div>
          <PermissionCheckboxes disabled={drafts[expandedUser].role === "Super Admin"} values={drafts[expandedUser].permissions} onChange={(permission, checked) => changeDraft(expandedUser, { permissions: changePermission(drafts[expandedUser].permissions, permission, checked) })} />
          {drafts[expandedUser].role === "Super Admin" && <p className="text-xs text-slate-400">Super Admin selalu memiliki seluruh izin.</p>}
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input checked={drafts[expandedUser].active} className="accent-indigo-600" onChange={(event) => changeDraft(expandedUser, { active: event.target.checked })} type="checkbox" />Akun aktif</label>
          <button className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50" disabled={isSaving} onClick={() => saveUser(expandedUser)} type="button">{isSaving ? <LoaderCircle className="animate-spin" size={15} /> : <Check size={15} />}Simpan aturan</button>
        </div>}
        <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-4 text-xs text-slate-400"><UserRound size={15} />Izin dapat disesuaikan untuk setiap akun. Akun nonaktif langsung kehilangan akses.</div>
      </section>
    </div>
  );
}
