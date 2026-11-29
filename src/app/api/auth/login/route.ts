import { NextResponse } from "next/server";
import { createSessionToken, toUserView } from "../../../../lib/auth";
import { getDefaultRoute } from "../../../../lib/permissions";
import { authenticateUser } from "../../../../lib/user-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let credentials: unknown;
  try {
    credentials = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan login tidak valid." }, { status: 400 });
  }

  if (typeof credentials !== "object" || credentials === null ||
      !("username" in credentials) || !("password" in credentials) ||
      typeof credentials.username !== "string" || credentials.username.length > 32 ||
      typeof credentials.password !== "string" || credentials.password.length > 128) {
    return NextResponse.json({ error: "Username atau password tidak sesuai." }, { status: 401 });
  }

  const user = await authenticateUser(credentials.username, credentials.password);
  if (!user) return NextResponse.json({ error: "Username atau password tidak sesuai." }, { status: 401 });

  const { token, maxAge } = await createSessionToken(user);
  const response = NextResponse.json({
    authenticated: true,
    user: toUserView(user),
    redirectTo: user.mustChangePassword ? "/ganti-password" : getDefaultRoute(user.permissions),
  });
  response.cookies.set("seleva_session", token, {
    httpOnly: true,
    maxAge,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
