import Link from "next/link";
import { Bell } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser, isAdmin, isLeader } from "@/lib/authz";
import { NavLink } from "@/components/NavLink";
import { SignOutButton } from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/ThemeToggle";

function Count({ n, tone }: { n: number; tone: "pending" | "open" }) {
  if (n <= 0) return null;
  return (
    <span className={`badge badge-${tone} mono px-1.5 py-0 text-[11px]`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

export async function NavBar() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [unread, pendingReviews] = await Promise.all([
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    isLeader(user.role)
      ? prisma.post.count({ where: { status: "SUBMITTED", authorId: { not: user.id } } })
      : Promise.resolve(0),
  ]);

  const links = (
    <>
      <NavLink href="/">Vault</NavLink>
      <NavLink href="/posts/new">Add an entry</NavLink>
      {isLeader(user.role) ? (
        <NavLink href="/review">
          Review <Count n={pendingReviews} tone="pending" />
        </NavLink>
      ) : null}
      {isAdmin(user.role) ? <NavLink href="/admin">Access</NavLink> : null}
    </>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-[-0.4px]">
          <span
            aria-hidden
            className="mono inline-flex size-6 items-center justify-center rounded-md bg-primary text-[11px] text-on-primary"
          >
            V
          </span>
          The Vault
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <NavLink
            href="/notifications"
            label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          >
            <Bell aria-hidden size={16} />
            <Count n={unread} tone="open" />
          </NavLink>
          <ThemeToggle />
          <div className="hidden items-center gap-2 border-l border-border pl-3 md:flex">
            <span className="hidden max-w-40 truncate text-sm text-fg-2 lg:inline">{user.name ?? user.email}</span>
            <SignOutButton />
          </div>
        </div>
      </div>

      {/* Mobile: links scroll on their own row. */}
      <nav aria-label="Main" className="flex items-center gap-1 overflow-x-auto border-t border-border px-3 py-1.5 md:hidden">
        {links}
        <span className="ml-auto pl-2">
          <SignOutButton />
        </span>
      </nav>
    </header>
  );
}
