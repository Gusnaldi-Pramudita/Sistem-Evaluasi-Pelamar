import { requirePermission } from "../../../lib/auth";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const user = await requirePermission("dashboard:view");
  return (
    <DashboardClient
      canEvaluate={user.permissions.includes("evaluation:view")}
      canViewAutomations={user.permissions.includes("summary:view")}
    />
  );
}
