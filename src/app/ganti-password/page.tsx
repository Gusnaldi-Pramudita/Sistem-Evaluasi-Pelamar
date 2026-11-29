import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ChangePasswordForm from "./ChangePasswordForm";
import { getSessionUser } from "../../lib/auth";

export default async function ChangePasswordPage() {
  const token = (await cookies()).get("seleva_session")?.value;
  const user = await getSessionUser(token);
  if (!user) redirect("/login");
  if (!user.mustChangePassword) redirect("/dashboard");
  return <ChangePasswordForm username={user.username} />;
}
