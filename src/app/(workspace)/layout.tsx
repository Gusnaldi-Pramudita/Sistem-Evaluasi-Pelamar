import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import MainLayout from "../../components/MainLayout";
import { AppProvider } from "../../components/AppProvider";
import { getSessionUser, toUserView } from "../../lib/auth";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const session = (await cookies()).get("seleva_session")?.value;
  const user = await getSessionUser(session);
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/ganti-password");
  return <AppProvider canViewSummary={user.permissions.includes("summary:view")}><MainLayout user={toUserView(user)}>{children}</MainLayout></AppProvider>;
}
