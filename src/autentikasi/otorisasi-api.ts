import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser } from "../lib/auth";
import type { Permission } from "../lib/permissions";

type HasilOtorisasiApi =
  | { pengguna: Awaited<ReturnType<typeof getSessionUser>> & {} }
  | { respons: NextResponse };

export async function periksaIzinApi(izin: Permission): Promise<HasilOtorisasiApi> {
  return periksaSalahSatuIzinApi([izin]);
}

export async function periksaSalahSatuIzinApi(daftarIzin: readonly Permission[]): Promise<HasilOtorisasiApi> {
  const token = (await cookies()).get("seleva_session")?.value;
  const pengguna = await getSessionUser(token);
  if (!pengguna) {
    return { respons: NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 }) };
  }
  if (pengguna.mustChangePassword) {
    return { respons: NextResponse.json({ error: "Ganti password awal sebelum menggunakan workspace." }, { status: 403 }) };
  }
  if (!daftarIzin.some((izin) => pengguna.permissions.includes(izin))) {
    return { respons: NextResponse.json({ error: "Akun tidak memiliki izin untuk tindakan ini." }, { status: 403 }) };
  }
  return { pengguna };
}
