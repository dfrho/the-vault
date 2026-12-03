import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

// Paths anyone can reach without signing in.
export function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname.startsWith("/api/auth") ||
    // Vercel Cron has no session; the route checks CRON_SECRET itself.
    pathname === "/api/cron/cleanup" ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico"
  );
}

// Light config (no Prisma) shared by the proxy and the full auth instance.
export const authConfig = {
  providers: [Google],
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = request.nextUrl;
      return isPublicPath(pathname) || isLoggedIn;
    },
  },
} satisfies NextAuthConfig;
