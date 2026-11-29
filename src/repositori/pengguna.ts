import { Prisma, type Pengguna, type Peran } from "../generated/prisma/client";
import { randomUUID } from "node:crypto";
import { klienPrisma } from "../konfigurasi/basis-data";
import { permissions, rolePermissions, type Permission, type UserRole, type UserView } from "../lib/permissions";
import type { StoredUser } from "../lib/user-store";
import { buatHashKataSandi, cocokkanKataSandi } from "../autentikasi/kata-sandi";

type PenggunaDenganPeran = Pengguna & { peran: Peran };
type MasukanPenggunaBaru = {
  username: string;
  name: string;
  password: string;
  role: UserRole;
  permissions: Permission[];
};
type PembaruanPengguna = {
  name?: string;
  role?: UserRole;
  permissions?: Permission[];
  active?: boolean;
};

const kodePeran: Record<UserRole, string> = {
  "Super Admin": "super_admin",
  "HR Evaluator": "evaluator_hr",
  Viewer: "peninjau",
};

function adalahIzin(izin: string): izin is Permission {
  return permissions.some((izinDikenal) => izinDikenal === izin);
}

function ubahKePenggunaTersimpan(pengguna: PenggunaDenganPeran): StoredUser {
  if (!isUserRole(pengguna.peran.nama)) {
    throw new Error("Peran pengguna pada basis data tidak dikenali.");
  }
  const izinValid = pengguna.izin.filter(adalahIzin);
  if (izinValid.length !== pengguna.izin.length) {
    throw new Error("Basis data memuat izin pengguna yang tidak dikenal.");
  }
  return {
    id: pengguna.id,
    username: pengguna.username,
    name: pengguna.nama,
    role: pengguna.peran.nama,
    permissions: izinValid,
    active: pengguna.aktif,
    mustChangePassword: pengguna.wajibGantiKataSandi,
    createdAt: pengguna.dibuatPada.toISOString(),
    passwordHash: pengguna.hashKataSandi,
    sessionVersion: pengguna.versiSesi,
  };
}

export function isUserRole(value: string): value is UserRole {
  return value === "Super Admin" || value === "HR Evaluator" || value === "Viewer";
}

async function pastikanPeran(role: UserRole) {
  const nama = role;
  const izin = [...rolePermissions[role]];
  return klienPrisma.peran.upsert({
    where: { kode: kodePeran[role] },
    create: { kode: kodePeran[role], nama, izin },
    update: { nama, izin },
  });
}

export async function ambilPenggunaDenganId(id: string) {
  const pengguna = await klienPrisma.pengguna.findUnique({
    where: { id },
    include: { peran: true },
  });
  return pengguna ? ubahKePenggunaTersimpan(pengguna) : null;
}

export async function ambilSemuaPengguna(): Promise<UserView[]> {
  const pengguna = await klienPrisma.pengguna.findMany({
    include: { peran: true },
    orderBy: { dibuatPada: "asc" },
  });
  return pengguna.map((item) => {
    const tersimpan = ubahKePenggunaTersimpan(item);
    return {
      id: tersimpan.id,
      username: tersimpan.username,
      name: tersimpan.name,
      role: tersimpan.role,
      permissions: tersimpan.permissions,
      active: tersimpan.active,
      mustChangePassword: tersimpan.mustChangePassword,
      createdAt: tersimpan.createdAt,
    };
  });
}

export async function autentikasiPenggunaBasisData(username: string, kataSandi: string) {
  const pengguna = await klienPrisma.pengguna.findFirst({
    where: { username: { equals: username.trim(), mode: "insensitive" } },
    include: { peran: true },
  });
  if (!pengguna || !pengguna.aktif || !cocokkanKataSandi(kataSandi, pengguna.hashKataSandi)) return null;
  return ubahKePenggunaTersimpan(pengguna);
}

export async function buatPenggunaBasisData(masukan: MasukanPenggunaBaru) {
  const peran = await pastikanPeran(masukan.role);
  const pengguna = await klienPrisma.pengguna.create({
    data: {
      id: randomUUID(),
      username: masukan.username.trim().toLowerCase(),
      nama: masukan.name,
      hashKataSandi: buatHashKataSandi(masukan.password),
      idPeran: peran.id,
      izin: masukan.role === "Super Admin" ? [...permissions] : [...new Set(masukan.permissions)],
    },
    include: { peran: true },
  });
  const tersimpan = ubahKePenggunaTersimpan(pengguna);
  return {
    id: tersimpan.id,
    username: tersimpan.username,
    name: tersimpan.name,
    role: tersimpan.role,
    permissions: tersimpan.permissions,
    active: tersimpan.active,
    mustChangePassword: tersimpan.mustChangePassword,
    createdAt: tersimpan.createdAt,
  };
}

export async function perbaruiPenggunaBasisData(id: string, perubahan: PembaruanPengguna) {
  const hasil = await klienPrisma.$transaction(async (transaksi) => {
    const target = await transaksi.pengguna.findUnique({
      where: { id },
      include: { peran: true },
    });
    if (!target) return null;
    const peran = perubahan.role ? await transaksi.peran.upsert({
      where: { kode: kodePeran[perubahan.role] },
      create: {
        kode: kodePeran[perubahan.role],
        nama: perubahan.role,
        izin: [...rolePermissions[perubahan.role]],
      },
      update: {
        nama: perubahan.role,
        izin: [...rolePermissions[perubahan.role]],
      },
    }) : undefined;
    const izinTambahan = perubahan.role === "Super Admin"
      ? [...permissions]
      : perubahan.permissions;
    const pengguna = await transaksi.pengguna.update({
      where: { id },
      data: {
        ...(perubahan.name !== undefined ? { nama: perubahan.name } : {}),
        ...(peran ? { idPeran: peran.id } : {}),
        ...(izinTambahan !== undefined ? { izin: izinTambahan } : {}),
        ...(perubahan.active !== undefined ? {
          aktif: perubahan.active,
          versiSesi: target.versiSesi + Number(perubahan.active !== target.aktif),
        } : {}),
      },
      include: { peran: true },
    });
    if (perubahan.role === "Super Admin" || perubahan.permissions?.includes("users:manage") || perubahan.active !== undefined) {
      const jumlahPengelola = await transaksi.pengguna.count({
        where: { aktif: true, izin: { has: "users:manage" } },
      });
      if (jumlahPengelola === 0) {
        throw new Error("Harus ada setidaknya satu pengguna aktif dengan izin mengelola pengguna.");
      }
    }
    return pengguna;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  return hasil ? ubahKePenggunaTersimpan(hasil) : null;
}

export async function gantiKataSandiPenggunaBasisData(id: string, kataSandiSaatIni: string | null, kataSandiBaru: string) {
  return klienPrisma.$transaction(async (transaksi) => {
    const pengguna = await transaksi.pengguna.findUnique({
      where: { id },
      include: { peran: true },
    });
    if (!pengguna || !pengguna.aktif) return null;
    if (kataSandiSaatIni !== null && !cocokkanKataSandi(kataSandiSaatIni, pengguna.hashKataSandi)) {
      throw new Error("Password saat ini tidak sesuai.");
    }
    const diperbarui = await transaksi.pengguna.update({
      where: { id },
      data: {
        hashKataSandi: buatHashKataSandi(kataSandiBaru),
        wajibGantiKataSandi: false,
        versiSesi: { increment: 1 },
      },
      include: { peran: true },
    });
    return ubahKePenggunaTersimpan(diperbarui);
  });
}

export function apakahKonflikPengguna(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
