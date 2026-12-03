import { cache } from "react";
import type { Role } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { resolveAccess } from "@/lib/access";

export type SessionUser = {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  role: Role;
};

/**
 * Returns the signed-in user or null. The session cookie only says who you
 * are; access and role come from the database on every request, so removing
 * someone from the allowlist or unsetting a leader takes effect immediately.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, image: true },
  });
  if (!user) return null;

  const { allowed, role } = await resolveAccess(user.email);
  if (!allowed) return null;
  return { ...user, role };
});

/** Throws if not signed in. Use inside server actions / route handlers. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authenticated.");
  return user;
}

export function isLeader(role: Role): boolean {
  return role === "LEADER" || role === "ADMIN";
}

export function isAdmin(role: Role): boolean {
  return role === "ADMIN";
}

/** Drafts are visible to their author and admins only. */
export function canViewPost(
  post: { status: string; authorId: string },
  user: SessionUser,
): boolean {
  return post.status !== "DRAFT" || post.authorId === user.id || isAdmin(user.role);
}

export async function requireLeader(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isLeader(user.role)) throw new Error("Leader access required.");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isAdmin(user.role)) throw new Error("Admin access required.");
  return user;
}
