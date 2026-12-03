import NextAuth from "next-auth";
import type { Role } from "@prisma/client";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db";
import { authConfig } from "@/auth.config";
import { resolveAccess } from "@/lib/access";
import { devLoginEnabled } from "@/lib/env";
import { recordSecurityEvent } from "@/lib/security";

// Local-only sign-in for testing without Google. Off unless AUTH_DEV_LOGIN=true
// outside production (src/lib/env.ts refuses to start otherwise). It still goes
// through the allowlist check in the signIn callback.
const devProviders = devLoginEnabled
  ? [
      Credentials({
        id: "dev",
        name: "Dev sign-in",
        credentials: { email: { label: "Email", type: "email" } },
        authorize: async (credentials) => {
          const email = String(credentials?.email ?? "").trim().toLowerCase();
          if (!email) return null;
          return { id: email, email, name: email.split("@")[0] };
        },
      }),
    ]
  : [];

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [...authConfig.providers, ...devProviders],
  callbacks: {
    ...authConfig.callbacks,
    // Allowlist gate: only permitted emails get past OAuth.
    async signIn({ user, account, profile }) {
      const email = user.email?.toLowerCase();
      if (!email) return false;
      if (account?.provider === "google" && profile?.email_verified !== true) {
        return false;
      }

      const { allowed, role } = await resolveAccess(email);
      if (!allowed) {
        await recordSecurityEvent("sign_in_denied", null, { reason: "not_allowlisted" });
        return false;
      }

      // Upsert our own User row (we don't use a DB adapter). The stored role is
      // informational; authorization reads the allowlist on every request.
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
