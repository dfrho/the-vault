"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="mono text-xs uppercase tracking-wider text-[color:var(--color-muted)] hover:text-[color:var(--color-brass)]"
    >
      Sign out
    </button>
  );
}
