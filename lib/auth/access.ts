import { userIdFieldOf, type ScopedUser } from "@/lib/api/shared/roles";

/** Back-office pages that do not exist for an owner ("Propriétaire"). */
const HIDDEN_FROM_OWNERS = ["/app/proprietaires"];

/** False for a page that is absent for the user's role: no menu entry, and its URL leads back to the dashboard. */
export function canAccessPath(user: ScopedUser, path: string): boolean {
  if (userIdFieldOf(user) !== "proprietaire_id") return true;
  return !HIDDEN_FROM_OWNERS.some((hidden) => path === hidden || path.startsWith(`${hidden}/`));
}
