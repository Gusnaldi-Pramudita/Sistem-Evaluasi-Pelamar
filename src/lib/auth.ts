import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Permission, UserView } from "./permissions";
import { getSessionSecret, getUserById, type StoredUser } from "./user-store";

const sessionDurationSeconds = 8 * 60 * 60;

type SessionClaims = {
  userId: string;
  sessionVersion: number;
  expiresAt: number;
};

function safeEqual(left: Buffer, right: Buffer) {
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function createSessionToken(user: Pick<StoredUser, "id" | "sessionVersion">) {
  const expiresAt = Math.floor(Date.now() / 1000) + sessionDurationSeconds;
  const payload = Buffer.from(JSON.stringify({
    userId: user.id,
    sessionVersion: user.sessionVersion,
    expiresAt,
  } satisfies SessionClaims)).toString("base64url");
  const signature = createHmac("sha256", await getSessionSecret()).update(payload).digest("base64url");
  return { token: `${payload}.${signature}`, maxAge: sessionDurationSeconds };
}

export async function getSessionUser(token: string | undefined) {
  if (!token) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;

  const expected = createHmac("sha256", await getSessionSecret()).update(payload).digest();
  const actual = Buffer.from(signature, "base64url");
  if (!safeEqual(actual, expected)) return null;

  let claims: SessionClaims;
  try {
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionClaims;
  } catch {
    return null;
  }
  if (
    typeof claims.userId !== "string" ||
    !Number.isInteger(claims.sessionVersion) ||
    !Number.isInteger(claims.expiresAt) ||
    claims.expiresAt <= Date.now() / 1000
  ) return null;

  const user = await getUserById(claims.userId);
  if (!user || !user.active || user.sessionVersion !== claims.sessionVersion) return null;
  return user;
}

export async function getCurrentUser() {
  const token = (await cookies()).get("seleva_session")?.value;
  return getSessionUser(token);
}

export function toUserView(user: StoredUser): UserView {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    permissions: user.permissions,
    active: user.active,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
  };
}

export async function requirePermission(permission: Permission) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/ganti-password");
  if (!user.permissions.includes(permission)) redirect("/forbidden");
  return user;
}
