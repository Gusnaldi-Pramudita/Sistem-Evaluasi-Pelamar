import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { permissions, type Permission, type UserRole, type UserView } from "./permissions";
import { buatHashKataSandi, cocokkanKataSandi } from "../autentikasi/kata-sandi";

export type StoredUser = UserView & {
  passwordHash: string;
  sessionVersion: number;
};

type UserStore = {
  version: 1;
  users: StoredUser[];
};

type NewUser = {
  username: string;
  name: string;
  password: string;
  role: UserRole;
  permissions: Permission[];
};

type UserUpdate = {
  name?: string;
  role?: UserRole;
  permissions?: Permission[];
  active?: boolean;
};

const dataDirectory = path.join(process.cwd(), ".data");
const storePath = path.join(dataDirectory, "users.json");
const secretPath = path.join(dataDirectory, "session-secret");
let storeQueue: Promise<void> = Promise.resolve();

function serializeStore<T>(operation: () => Promise<T>): Promise<T> {
  const result = storeQueue.then(operation, operation);
  storeQueue = result.then(() => undefined, () => undefined);
  return result;
}

function initialAdmin(): StoredUser {
  const username = process.env.INITIAL_ADMIN_USERNAME?.trim();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  if (
    !username ||
    !/^[a-zA-Z0-9._-]{3,32}$/.test(username) ||
    !password ||
    password.length < 16 ||
    password.length > 128
  ) {
    throw new Error("Atur INITIAL_ADMIN_USERNAME dan INITIAL_ADMIN_PASSWORD yang kuat sebelum membuat penyimpanan akun baru.");
  }

  return {
    id: randomUUID(),
    username,
    name: "Administrator",
    role: "Super Admin",
    permissions: [...permissions],
    active: true,
    mustChangePassword: true,
    createdAt: new Date().toISOString(),
    passwordHash: buatHashKataSandi(password),
    sessionVersion: 0,
  };
}

async function writeStore(store: UserStore) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${storePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(store, null, 2), { encoding: "utf8", flag: "wx" });
  await rename(temporaryPath, storePath);
}

async function readStore() {
  try {
    const parsed: unknown = JSON.parse(await readFile(storePath, "utf8"));
    if (
      typeof parsed !== "object" || parsed === null ||
      !("version" in parsed) || parsed.version !== 1 ||
      !("users" in parsed) || !Array.isArray(parsed.users)
    ) {
      throw new Error("File penyimpanan user tidak memiliki format yang valid.");
    }
    return parsed as UserStore;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
      await mkdir(dataDirectory, { recursive: true });
      const store: UserStore = { version: 1, users: [initialAdmin()] };
      await writeStore(store);
      return store;
    }
    throw error;
  }
}

export function isPermission(value: unknown): value is Permission {
  return typeof value === "string" && permissions.includes(value as Permission);
}

function normalizePermissions(role: UserRole, values: Permission[]) {
  return role === "Super Admin" ? [...permissions] : [...new Set(values)];
}

function toUserView(user: StoredUser): UserView {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    permissions: user.permissions,
    active: user.active,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
  };
}

export async function getUsers() {
  if (process.env.DATABASE_URL) {
    const repositori = await import("../repositori/pengguna");
    return repositori.ambilSemuaPengguna();
  }
  return serializeStore(async () => (await readStore()).users.map((user) => ({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    permissions: user.permissions,
    active: user.active,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
  })));
}

export async function getUserById(id: string) {
  if (process.env.DATABASE_URL) {
    const repositori = await import("../repositori/pengguna");
    return repositori.ambilPenggunaDenganId(id);
  }
  return serializeStore(async () => (await readStore()).users.find((user) => user.id === id) ?? null);
}

export async function authenticateUser(username: string, password: string) {
  if (process.env.DATABASE_URL) {
    const repositori = await import("../repositori/pengguna");
    return repositori.autentikasiPenggunaBasisData(username, password);
  }
  return serializeStore(async () => {
    const user = (await readStore()).users.find((item) => item.username.toLowerCase() === username.trim().toLowerCase());
    if (!user || !user.active || !cocokkanKataSandi(password, user.passwordHash)) return null;
    return user;
  });
}

export async function getSessionSecret() {
  const configuredSecret = process.env.SESSION_SECRET;
  if (configuredSecret) {
    if (configuredSecret.length < 32) throw new Error("SESSION_SECRET harus berisi minimal 32 karakter.");
    return configuredSecret;
  }

  await mkdir(dataDirectory, { recursive: true });
  try {
    return await readFile(secretPath, "utf8");
  } catch (error) {
    if (typeof error !== "object" || error === null || !("code" in error) || error.code !== "ENOENT") throw error;
  }

  const secret = randomBytes(48).toString("base64url");
  try {
    await writeFile(secretPath, secret, { encoding: "utf8", flag: "wx" });
    return secret;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "EEXIST") {
      return readFile(secretPath, "utf8");
    }
    throw error;
  }
}

export async function createManagedUser(input: NewUser) {
  if (process.env.DATABASE_URL) {
    const repositori = await import("../repositori/pengguna");
    return repositori.buatPenggunaBasisData(input);
  }
  return serializeStore(async () => {
    const store = await readStore();
    if (store.users.some((user) => user.username.toLowerCase() === input.username.toLowerCase())) {
      throw new Error("Username tersebut sudah digunakan.");
    }
    const user: StoredUser = {
      id: randomUUID(),
      username: input.username,
      name: input.name,
      role: input.role,
      permissions: normalizePermissions(input.role, input.permissions),
      active: true,
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
      passwordHash: buatHashKataSandi(input.password),
      sessionVersion: 0,
    };
    await writeStore({ ...store, users: [...store.users, user] });
    return toUserView(user);
  });
}

export async function updateManagedUser(id: string, update: UserUpdate) {
  if (process.env.DATABASE_URL) {
    const repositori = await import("../repositori/pengguna");
    return repositori.perbaruiPenggunaBasisData(id, update);
  }
  return serializeStore(async () => {
    const store = await readStore();
    const target = store.users.find((user) => user.id === id);
    if (!target) return null;

    const updatedUser: StoredUser = {
      ...target,
      sessionVersion: target.sessionVersion + Number(update.active !== undefined && update.active !== target.active),
      ...(update.name !== undefined ? { name: update.name } : {}),
      ...(update.role !== undefined ? { role: update.role } : {}),
      ...(update.permissions !== undefined ? { permissions: update.permissions } : {}),
      ...(update.active !== undefined ? { active: update.active } : {}),
    };
    if (updatedUser.role === "Super Admin") updatedUser.permissions = [...permissions];
    const updatedUsers = store.users.map((user) => user.id === id ? updatedUser : user);
    if (!updatedUsers.some((user) => user.active && user.permissions.includes("users:manage"))) {
      throw new Error("Harus ada setidaknya satu user aktif dengan izin mengelola user.");
    }
    await writeStore({ ...store, users: updatedUsers });
    return toUserView(updatedUser);
  });
}

export async function changeUserPassword(id: string, currentPassword: string | null, newPassword: string) {
  if (process.env.DATABASE_URL) {
    const repositori = await import("../repositori/pengguna");
    return repositori.gantiKataSandiPenggunaBasisData(id, currentPassword, newPassword);
  }
  return serializeStore(async () => {
    const store = await readStore();
    const user = store.users.find((item) => item.id === id);
    if (!user || !user.active) return null;
    if (currentPassword !== null && !cocokkanKataSandi(currentPassword, user.passwordHash)) {
      throw new Error("Password saat ini tidak sesuai.");
    }
    const updatedUser: StoredUser = {
      ...user,
      passwordHash: buatHashKataSandi(newPassword),
      mustChangePassword: false,
      sessionVersion: user.sessionVersion + 1,
    };
    await writeStore({
      ...store,
      users: store.users.map((item) => item.id === id ? updatedUser : item),
    });
    return updatedUser;
  });
}
