import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser, isAdmin, isLeader } from "@/lib/authz";
import { SignOutButton } from "@/components/SignOutButton";

export async function NavBar() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [unread, pendingReviews] = await Promise.all([
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    isLeader(user.role)
      ? prisma.post.count({
          where: {
            status: { in: ["SUBMITTED", "CHANGES_REQUESTED"] },
            authorId: { not: user.id },
          },
        })
      : Promise.resolve(0),
  ]);

  return (
    <header className="sticky top-0 z-20 border-b border-[color:var(--color-line)] bg-[color:var(--color-ink-2)]/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="display text-lg font-700 tracking-tight text-[color:var(--color-parchment)]">
            THE VAULT
          </span>
          <span className="eyebrow hidden sm:inline">Team AI archive</span>
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          <NavLink href="/">Vault</NavLink>
          <NavLink href="/posts/new">Contribute</NavLink>
          {isLeader(user.role) ? (
            <NavLink href="/review">
              Review
              {pendingReviews > 0 ? (
                <span className="ml-1 rounded-full bg-[color:var(--color-brass)] px-1.5 py-0.5 text-[0.6rem] text-[#241a08]">
                  {pendingReviews}
                </span>
              ) : null}
            </NavLink>
          ) : null}
          {isAdmin(user.role) ? <NavLink href="/admin">Admin</NavLink> : null}
          <NavLink href="/notifications">
            <span aria-hidden>🔔</span>
            {unread > 0 ? (
              <span className="ml-1 rounded-full bg-[color:var(--color-verdigris)] px-1.5 py-0.5 text-[0.6rem] text-[#06231b]">
                {unread}
              </span>
            ) : null}
          </NavLink>

          <div className="ml-2 hidden items-center gap-2 border-l border-[color:var(--color-line)] pl-3 md:flex">
            <span className="mono text-xs text-[color:var(--color-muted)]">
              {user.name ?? user.email}
            </span>
            <SignOutButton />
          </div>
        </nav>
      </div>
    </header>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="mono uppercase tracking-wider text-xs text-[color:var(--color-muted)] transition-colors hover:text-[color:var(--color-brass)]"
    >
      {children}
    </Link>
  );
}
