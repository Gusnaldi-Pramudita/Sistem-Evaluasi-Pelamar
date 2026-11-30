import { requirePermission } from "../../../lib/auth";
import PengaturanClient from "./PengaturanClient";

export default async function PengaturanPage() {
  const user = await requirePermission("settings:view");
  const canManagePositions = user.permissions.includes("users:manage") || user.permissions.includes("evaluation:submit");
  const aiTerkonfigurasi = Boolean(
    process.env.AI_PROVIDER_URL &&
    process.env.AI_PROVIDER_API_KEY &&
    process.env.AI_MODEL,
  );
  const webhookTerkonfigurasi = Boolean(
    process.env.N8N_WEBHOOK_URL &&
    process.env.N8N_WEBHOOK_TOKEN,
  );

  return (
    <PengaturanClient
      aiTerkonfigurasi={aiTerkonfigurasi}
      canManagePositions={canManagePositions}
      webhookTerkonfigurasi={webhookTerkonfigurasi}
    />
  );
}
