import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser, isAdmin } from "@/lib/authz";
import { AdminPanel, type AllowlistRow } from "@/components/AdminPanel";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user.role)) redirect("/");

  const [entries, users] = await Promise.all([
    prisma.allowlistEntry.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.user.findMany({ select: { email: true } }),
  ]);
  const signedIn = new Set(users.map((u) => u.email));

  const rows: AllowlistRow[] = entries.map((e) => ({
    email: e.email,
    designatedRole: e.designatedRole,
    invitedByEmail: e.invitedByEmail,
    hasSignedIn: signedIn.has(e.email),
  }));
  const leaderCount = rows.filter((r) => r.designatedRole === "LEADER").length;

  return (
    <div className="flex flex-col gap-8">
      <header className="border-b border-[color:var(--color-line)] pb-6">
        <p className="eyebrow">Administration</p>
        <h1 className="display mt-1 text-3xl font-700 tracking-tight">
          Manage access
        </h1>
        <p className="mt-2 text-[color:var(--color-muted)]">
          Control who can sign in and appoint the two team leaders who approve
          entries.
        </p>
      </header>
      <AdminPanel
        entries={rows}
        leaderCount={leaderCount}
        adminEmail={user.email.toLowerCase()}
      />
    </div>
  );
}
