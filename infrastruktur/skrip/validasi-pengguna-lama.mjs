const izinDikenal = new Set([
  "dashboard:view",
  "evaluation:view",
  "evaluation:submit",
  "summary:view",
  "summary:export",
  "users:manage",
  "settings:view",
  "help:view",
]);
const peranDikenal = new Map([
  ["Super Admin", "super_admin"],
  ["HR Evaluator", "evaluator_hr"],
  ["Viewer", "peninjau"],
]);

export const izinBawaanPeran = new Map([
  ["Super Admin", [...izinDikenal]],
  ["HR Evaluator", ["dashboard:view", "evaluation:view", "evaluation:submit", "summary:view", "summary:export", "help:view"]],
  ["Viewer", ["dashboard:view", "summary:view", "help:view"]],
]);

export function validasiPenggunaLama(parsed) {
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    parsed.version !== 1 ||
    !Array.isArray(parsed.users)
  ) {
    throw new Error("Struktur berkas pengguna lama tidak valid; migrasi dibatalkan.");
  }

  const idTerlihat = new Set();
  const namaTerlihat = new Set();
  return parsed.users.map((pengguna) => {
    if (
      typeof pengguna !== "object" ||
      pengguna === null ||
      typeof pengguna.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(pengguna.id) ||
      typeof pengguna.username !== "string" ||
      !/^[a-zA-Z0-9._-]{3,32}$/.test(pengguna.username) ||
      typeof pengguna.name !== "string" ||
      !pengguna.name.trim() ||
      !peranDikenal.has(pengguna.role) ||
      !Array.isArray(pengguna.permissions) ||
      !pengguna.permissions.every((izin) => typeof izin === "string" && izinDikenal.has(izin)) ||
      new Set(pengguna.permissions).size !== pengguna.permissions.length ||
      typeof pengguna.active !== "boolean" ||
      typeof pengguna.mustChangePassword !== "boolean" ||
      !Number.isInteger(pengguna.sessionVersion) ||
      pengguna.sessionVersion < 0 ||
      typeof pengguna.createdAt !== "string" ||
      Number.isNaN(Date.parse(pengguna.createdAt)) ||
      typeof pengguna.passwordHash !== "string"
    ) {
      throw new Error("Satu atau lebih record pengguna tidak valid; migrasi dibatalkan.");
    }

    const [garam, hash, tambahan] = pengguna.passwordHash.split(".");
    if (
      !garam ||
      !hash ||
      tambahan ||
      !/^[A-Za-z0-9_-]+$/.test(garam) ||
      !/^[A-Za-z0-9_-]+$/.test(hash) ||
      Buffer.from(garam, "base64url").length !== 16 ||
      Buffer.from(hash, "base64url").length !== 64
    ) {
      throw new Error("Format hash password lama tidak dikenali; migrasi dibatalkan tanpa mengubah data.");
    }

    const idNormal = pengguna.id.toLowerCase();
    const namaNormal = pengguna.username.toLowerCase();
    if (idTerlihat.has(idNormal) || namaTerlihat.has(namaNormal)) {
      throw new Error("Terdapat identifier duplikat pada berkas pengguna; migrasi dibatalkan.");
    }
    idTerlihat.add(idNormal);
    namaTerlihat.add(namaNormal);

    return {
      id: idNormal,
      nama: pengguna.name.trim(),
      username: pengguna.username,
      hashKataSandi: pengguna.passwordHash,
      namaPeran: pengguna.role,
      izin: pengguna.permissions,
      aktif: pengguna.active,
      wajibGantiKataSandi: pengguna.mustChangePassword,
      versiSesi: pengguna.sessionVersion,
      dibuatPada: new Date(pengguna.createdAt),
    };
  });
}
