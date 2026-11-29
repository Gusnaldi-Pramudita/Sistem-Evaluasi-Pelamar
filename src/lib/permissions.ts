export const permissions = [
  "dashboard:view",
  "evaluation:view",
  "evaluation:submit",
  "summary:view",
  "summary:export",
  "users:manage",
  "settings:view",
  "help:view",
] as const;

export type Permission = (typeof permissions)[number];
export type UserRole = "Super Admin" | "HR Evaluator" | "Viewer";

export function isUserRole(value: unknown): value is UserRole {
  return value === "Super Admin" || value === "HR Evaluator" || value === "Viewer";
}

export const permissionLabels: Record<Permission, string> = {
  "dashboard:view": "Melihat dashboard",
  "evaluation:view": "Membuka halaman evaluasi",
  "evaluation:submit": "Mengirim CV untuk evaluasi",
  "summary:view": "Melihat ringkasan pelamar",
  "summary:export": "Mengekspor data pelamar",
  "users:manage": "Mengelola user dan izin",
  "settings:view": "Membuka pengaturan",
  "help:view": "Membuka bantuan",
};

export const rolePermissions: Record<UserRole, Permission[]> = {
  "Super Admin": [...permissions],
  "HR Evaluator": ["dashboard:view", "evaluation:view", "evaluation:submit", "summary:view", "summary:export", "help:view"],
  Viewer: ["dashboard:view", "summary:view", "help:view"],
};

export function isValidPermissionSet(values: unknown): values is Permission[] {
  if (!Array.isArray(values) || !values.every((value) => typeof value === "string" && permissions.includes(value as Permission))) {
    return false;
  }
  if (new Set(values).size !== values.length) return false;
  if (values.includes("evaluation:submit") && !values.includes("evaluation:view")) return false;
  if (values.includes("summary:export") && !values.includes("summary:view")) return false;
  return values.some((value) => [
    "dashboard:view",
    "evaluation:view",
    "summary:view",
    "users:manage",
    "settings:view",
    "help:view",
  ].includes(value as Permission));
}

export function getDefaultRoute(values: Permission[]) {
  if (values.includes("dashboard:view")) return "/dashboard";
  if (values.includes("evaluation:view")) return "/evaluasi";
  if (values.includes("summary:view")) return "/ringkasan";
  if (values.includes("users:manage")) return "/users";
  if (values.includes("settings:view")) return "/pengaturan";
  if (values.includes("help:view")) return "/bantuan";
  return "/forbidden";
}

export type UserView = {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  permissions: Permission[];
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string;
};
