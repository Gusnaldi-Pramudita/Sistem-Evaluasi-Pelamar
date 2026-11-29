import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser, toUserView } from "../../../../lib/auth";

export async function GET() {
  const token = (await cookies()).get("seleva_session")?.value;
  const user = await getSessionUser(token);
  if (!user) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  return NextResponse.json({ user: toUserView(user) });
}
