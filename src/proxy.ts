import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Proxy (Next 16, Node runtime): protects every route except the public ones
// (see authConfig.callbacks.authorized).
const { auth } = NextAuth(authConfig);
export const proxy = auth;

export const config = {
  // Run on all paths except Next internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
