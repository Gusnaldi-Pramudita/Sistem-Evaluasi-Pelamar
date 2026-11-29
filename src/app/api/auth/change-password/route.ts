import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSessionToken, getSessionUser, toUserView } from "../../../../lib/auth";
import { getDefaultRoute } from "../../../../lib/permissions";
import { changeUserPassword } from "../../../../lib/user-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const token = (await cookies()).get("seleva_session")?.value;
  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Silakan login kembali." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
  if (
    typeof body !== "object" || body === null ||
    !("currentPassword" in body) || typeof body.currentPassword !== "string" ||
    !("newPassword" in body) || typeof body.newPassword !== "string"
  ) return NextResponse.json({ error: "Lengkapi password saat ini dan password baru." }, { status: 400 });
  if (body.currentPassword.length > 128) {
    return NextResponse.json({ error: "Password saat ini tidak sesuai." }, { status: 400 });
  }
  if (!body.newPassword.length || body.newPassword.length > 128) {
    return NextResponse.json({ error: "Password baru wajib diisi dan maksimal 128 karakter." }, { status: 400 });
  }
  if (body.newPassword === body.currentPassword) {
    return NextResponse.json({ error: "Password baru harus berbeda dari password saat ini." }, { status: 400 });
  }

  try {
    const updatedUser = await changeUserPassword(user.id, body.currentPassword, body.newPassword);
    if (!updatedUser) return NextResponse.json({ error: "Akun tidak aktif atau tidak ditemukan." }, { status: 401 });
    const session = await createSessionToken(updatedUser);
    const response = NextResponse.json({
      user: toUserView(updatedUser),
      redirectTo: getDefaultRoute(updatedUser.permissions),
    });
    response.cookies.set("seleva_session", session.token, {
      httpOnly: true,
      maxAge: session.maxAge,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return response;
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Tidak dapat mengganti password.",
    }, { status: 400 });
  }
}
