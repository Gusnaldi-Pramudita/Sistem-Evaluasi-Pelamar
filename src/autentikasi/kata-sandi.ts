import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function buatHashKataSandi(kataSandi: string) {
  const garam = randomBytes(16);
  const hash = scryptSync(kataSandi, garam, 64);
  return `${garam.toString("base64url")}.${hash.toString("base64url")}`;
}

export function cocokkanKataSandi(kataSandi: string, hashTersimpan: string) {
  const [nilaiGaram, nilaiHash, tambahan] = hashTersimpan.split(".");
  if (!nilaiGaram || !nilaiHash || tambahan) return false;
  const garam = Buffer.from(nilaiGaram, "base64url");
  const hashDiharapkan = Buffer.from(nilaiHash, "base64url");
  if (!garam.length || hashDiharapkan.length !== 64) return false;
  const hashAktual = scryptSync(kataSandi, garam, hashDiharapkan.length);
  return timingSafeEqual(hashAktual, hashDiharapkan);
}
