import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";

export function adminEmail(): string {
  return (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
}

/**
 * Who may sign in, and with what role. Source of truth: the allowlist, plus the
 * bootstrap ADMIN_EMAIL. Checked at sign-in and again on every request.
 */
export async function resolveAccess(
  email: string,
): Promise<{ allowed: boolean; role: Role }> {
  const normalized = email.trim().toLowerCase();
  if (adminEmail() && normalized === adminEmail()) {
    return { allowed: true, role: "ADMIN" };
  }
  const entry = await prisma.allowlistEntry.findUnique({
    where: { email: normalized },
  });
  if (!entry) return { allowed: false, role: "MEMBER" };
  return { allowed: true, role: entry.designatedRole };
}
