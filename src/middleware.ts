import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Edge middleware: protects every route except the public ones (see authConfig).
export const { auth: middleware } = NextAuth(authConfig);
export default middleware;

export const config = {
  // Run on all paths except Next internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
