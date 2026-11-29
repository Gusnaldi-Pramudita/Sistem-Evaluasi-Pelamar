import { timingSafeEqual } from "node:crypto";

export function validasiTokenAutomasi(permintaan: Request) {
  const rahasiaDiharapkan = process.env.N8N_WEBHOOK_TOKEN;
  const rahasiaDiberikan = permintaan.headers.get("x-webhook-token");
  if (!rahasiaDiharapkan || !rahasiaDiberikan) return false;
  const bytesDiharapkan = Buffer.from(rahasiaDiharapkan, "utf8");
  const bytesDiberikan = Buffer.from(rahasiaDiberikan, "utf8");
  return bytesDiharapkan.length === bytesDiberikan.length &&
    timingSafeEqual(bytesDiharapkan, bytesDiberikan);
}
