import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/authz";
import { formatDate } from "@/lib/posts";
import { markAllNotificationsRead } from "@/app/actions/notifications";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="display-lg">Notifications.</h1>
          <p className="text-sm text-fg-2">
            {unread > 0 ? `${unread} unread.` : "You're up to date."}
          </p>
        </div>
        {unread > 0 ? (
          <form
            action={async () => {
              "use server";
              await markAllNotificationsRead();
            }}
          >
            <button type="submit" className="btn btn-ghost btn-sm">
              Mark all as read
            </button>
          </form>
        ) : null}
      </header>

      {notifications.length === 0 ? (
        <div className="rounded-[var(--radius-dialog)] bg-surface-2 px-6 py-12 text-center text-sm text-fg-2">
          Nothing yet. Reviews, ratings and comments on your entries show up here.
        </div>
      ) : (
        <ul className="panel divide-y divide-border overflow-hidden">
          {notifications.map((n) => {
            const inner = (
              <div className="flex items-start gap-3 px-4 py-3">
                <span
                  aria-hidden
                  className={`mt-2 size-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-link"}`}
                />
                <span className={`flex-1 text-sm ${n.readAt ? "text-fg-2" : "font-medium text-fg"}`}>
                  {!n.readAt ? <span className="sr-only">Unread: </span> : null}
                  {n.message}
                </span>
                <span className="shrink-0 text-xs text-fg-3">{formatDate(n.createdAt)}</span>
              </div>
            );
            return (
              <li key={n.id}>
                {n.postId ? (
                  <Link href={`/posts/${n.postId}`} className="block hover:bg-surface-2">
                    {inner}
                  </Link>
                ) : (
                  inner
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
