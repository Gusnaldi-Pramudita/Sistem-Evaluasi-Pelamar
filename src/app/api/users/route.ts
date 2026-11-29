import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser } from "../../../lib/auth";
import { isUserRole, isValidPermissionSet, type Permission } from "../../../lib/permissions";
import { createManagedUser, getUsers } from "../../../lib/user-store";

async function getManager() {
  const token = (await cookies()).get("seleva_session")?.value;
  const user = await getSessionUser(token);
  return user && !user.mustChangePassword && user.permissions.includes("users:manage") ? user : null;
}

export async function GET() {
  const manager = await getManager();
  if (!manager) return NextResponse.json({ error: "Tidak memiliki izin mengelola user." }, { status: 403 });
  return NextResponse.json({ users: await getUsers() });
}

export async function POST(request: Request) {
  const manager = await getManager();
  if (!manager) return NextResponse.json({ error: "Tidak memiliki izin mengelola user." }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
  if (
    typeof body !== "object" || body === null ||
    !("username" in body) || typeof body.username !== "string" ||
    !("name" in body) || typeof body.name !== "string" ||
    !("password" in body) || typeof body.password !== "string" ||
    !("role" in body) || !isUserRole(body.role) ||
    !("permissions" in body) || !isValidPermissionSet(body.permissions)
  ) return NextResponse.json({ error: "Data user tidak lengkap atau tidak valid." }, { status: 400 });

  const username = body.username.trim();
  const name = body.name.trim();
  const password = body.password;
  const userPermissions = body.permissions as Permission[];
  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) {
    return NextResponse.json({ error: "Username harus 3–32 karakter: huruf, angka, titik, garis bawah, atau tanda hubung." }, { status: 400 });
  }
  if (!name || name.length > 80) return NextResponse.json({ error: "Nama harus 1–80 karakter." }, { status: 400 });
  if (!password.length || password.length > 128) {
    return NextResponse.json({ error: "Password user wajib diisi dan maksimal 128 karakter." }, { status: 400 });
  }
  try {
    const user = await createManagedUser({ username, name, password, role: body.role, permissions: userPermissions });
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Tidak dapat membuat user.",
    }, { status: 409 });
  }
}
