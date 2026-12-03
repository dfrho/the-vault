import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser, isAdmin } from "@/lib/authz";
import { AdminPanel, type AllowlistRow } from "@/components/AdminPanel";
import { adminEmail } from "@/lib/access";
import { LEADER_CAP } from "@/lib/constants";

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
      <header className="flex max-w-2xl flex-col gap-2">
        <h1 className="display-lg">Access.</h1>
        <p className="text-fg-2">
          Choose who can sign in and appoint up to {LEADER_CAP} leaders who approve entries.
        </p>
      </header>
      <AdminPanel
        entries={rows}
        leaderCount={leaderCount}
        currentEmail={user.email.toLowerCase()}
        bootstrapEmail={adminEmail()}
      />
    </div>
  );
}
