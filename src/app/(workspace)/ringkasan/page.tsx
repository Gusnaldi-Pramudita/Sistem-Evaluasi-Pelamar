import { requirePermission } from "../../../lib/auth";
import RingkasanClient from "./RingkasanClient";

export default async function RingkasanPage() {
  const user = await requirePermission("summary:view");
  return (
    <RingkasanClient
      canExport={user.permissions.includes("summary:export")}
      canReview={user.permissions.includes("evaluation:submit")}
    />
  );
}
