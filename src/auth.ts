import NextAuth from "next-auth";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { authConfig } from "@/auth.config";

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();

/**
 * Decide whether an email may sign in, and with what role.
 * Source of truth: the AllowlistEntry table, plus the bootstrap ADMIN_EMAIL.
 * Returns null when the email is not permitted.
 */
async function resolveAccess(
  email: string,
): Promise<{ allowed: boolean; role: Role }> {
  const normalized = email.trim().toLowerCase();

  if (ADMIN_EMAIL && normalized === ADMIN_EMAIL) {
    return { allowed: true, role: "ADMIN" };
  }

  const entry = await prisma.allowlistEntry.findUnique({
    where: { email: normalized },
  });
  if (!entry) return { allowed: false, role: "MEMBER" };
  return { allowed: true, role: entry.designatedRole };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    // Allowlist gate: only permitted emails get past OAuth.
    async signIn({ user }) {
      const email = user.email?.toLowerCase();
      if (!email) return false;

      const { allowed, role } = await resolveAccess(email);
      if (!allowed) return false;

      // Upsert our own User row (we don't use a DB adapter). Keep the role in
      // sync with the allowlist designation, but never downgrade an ADMIN that
      // was set out-of-band unless the allowlist explicitly says MEMBER/LEADER.
      await prisma.user.upsert({
        where: { email },
        update: { name: user.name, image: user.image, role },
        create: { email, name: user.name, image: user.image, role },
      });
      return true;
    },
    async jwt({ token, user }) {
      // On initial sign-in, load our internal id + role onto the token.
      if (user?.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() },
          select: { id: true, role: true },
        });
        if (dbUser) {
          token.uid = dbUser.id;
          token.role = dbUser.role;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.uid as string) ?? "";
        session.user.role = (token.role as Role) ?? "MEMBER";
      }
      return session;
    },
  },
});
