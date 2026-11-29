import { requirePermission } from "../../../lib/auth";
import EvaluasiClient from "./EvaluasiClient";

export default async function EvaluasiPage() {
  const user = await requirePermission("evaluation:view");
  return <EvaluasiClient canSubmit={user.permissions.includes("evaluation:submit")} />;
}
