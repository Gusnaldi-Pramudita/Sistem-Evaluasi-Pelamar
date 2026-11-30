import { requirePermission } from "../../../lib/auth";
import EvaluasiClient from "./EvaluasiClient";

export default async function EvaluasiPage() {
  const user = await requirePermission("evaluation:view");
  const canSubmit = user.permissions.includes("evaluation:submit");
  const canCreatePosition = user.permissions.includes("users:manage") || canSubmit;
  return <EvaluasiClient canCreatePosition={canCreatePosition} canSubmit={canSubmit} />;
}
