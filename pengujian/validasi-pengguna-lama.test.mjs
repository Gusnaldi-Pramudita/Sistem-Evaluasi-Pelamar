import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import test from "node:test";
import { validasiPenggunaLama } from "../infrastruktur/skrip/validasi-pengguna-lama.mjs";

function buatSumberPengguna() {
  const garam = randomBytes(16);
  const hash = scryptSync("kata sandi sintetis", garam, 64);
  return {
    version: 1,
    users: [{
      id: "8a30585a-a641-4de6-aaf1-a511a8c9870a",
      username: "admin-uji",
      name: "Admin Sintetis",
      role: "Super Admin",
      permissions: ["dashboard:view", "users:manage"],
      active: true,
      mustChangePassword: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      passwordHash: `${garam.toString("base64url")}.${hash.toString("base64url")}`,
      sessionVersion: 0,
    }],
  };
}

test("validasi mempertahankan identifier dan hash password sintetis", () => {
  const sumber = buatSumberPengguna();
  const hasil = validasiPenggunaLama(sumber);

  assert.equal(hasil.length, 1);
  assert.equal(hasil[0].id, sumber.users[0].id);
  assert.equal(hasil[0].hashKataSandi, sumber.users[0].passwordHash);
});

test("validasi menolak hash password yang rusak", () => {
  const sumber = buatSumberPengguna();
  sumber.users[0].passwordHash = "bukan-hash";

  assert.throws(() => validasiPenggunaLama(sumber), /Format hash password lama/);
});

test("validasi menolak identifier pengguna duplikat", () => {
  const sumber = buatSumberPengguna();
  sumber.users.push({ ...sumber.users[0], username: "ADMIN-UJI" });

  assert.throws(() => validasiPenggunaLama(sumber), /identifier duplikat/);
});
