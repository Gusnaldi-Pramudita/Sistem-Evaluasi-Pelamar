import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser } from "../../../../lib/auth";
import { isUserRole, isValidPermissionSet, type Permission } from "../../../../lib/permissions";
import { updateManagedUser } from "../../../../lib/user-store";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get("seleva_session")?.value;
  const manager = await getSessionUser(token);
  if (!manager || manager.mustChangePassword || !manager.permissions.includes("users:manage")) {
    return NextResponse.json({ error: "Tidak memiliki izin mengelola user." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const update: { name?: string; role?: "Super Admin" | "HR Evaluator" | "Viewer"; permissions?: Permission[]; active?: boolean } = {};
  if ("name" in input) {
    if (typeof input.name !== "string" || !input.name.trim() || input.name.trim().length > 80) {
      return NextResponse.json({ error: "Nama harus 1–80 karakter." }, { status: 400 });
    }
    update.name = input.name.trim();
  }
  if ("role" in input) {
    if (!isUserRole(input.role)) return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
    update.role = input.role;
  }
  if ("permissions" in input) {
    if (!isValidPermissionSet(input.permissions)) {
      return NextResponse.json({ error: "Daftar izin tidak valid." }, { status: 400 });
    }
    update.permissions = input.permissions as Permission[];
  }
  if ("active" in input) {
    if (typeof input.active !== "boolean") return NextResponse.json({ error: "Status aktif tidak valid." }, { status: 400 });
    update.active = input.active;
  }
  if (!Object.keys(update).length) {
    return NextResponse.json({ error: "Tidak ada perubahan atau daftar izin duplikat." }, { status: 400 });
  }

  try {
    const { id } = await context.params;
    const user = await updateManagedUser(id, update);
    if (!user) return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Tidak dapat mengubah user.",
    }, { status: 400 });
  }
}
