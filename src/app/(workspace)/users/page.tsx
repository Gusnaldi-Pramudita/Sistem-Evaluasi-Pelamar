import { requirePermission } from "../../../lib/auth";
import { getUsers } from "../../../lib/user-store";
import UsersClient from "./UsersClient";

export default async function UsersPage() {
  await requirePermission("users:manage");
  return <UsersClient initialUsers={await getUsers()} />;
}
