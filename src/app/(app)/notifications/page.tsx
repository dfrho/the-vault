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
      <header className="flex items-center justify-between border-b border-[color:var(--color-line)] pb-4">
        <div>
          <p className="eyebrow">Activity</p>
          <h1 className="display mt-1 text-2xl font-700">Notifications</h1>
        </div>
        {unread > 0 ? (
          <form
            action={async () => {
              "use server";
              await markAllNotificationsRead();
            }}
          >
            <button type="submit" className="btn btn-ghost">
              Mark all read
            </button>
          </form>
        ) : null}
      </header>

      {notifications.length === 0 ? (
        <p className="text-sm text-[color:var(--color-faint)]">
          Nothing yet. Activity on your entries will show up here.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {notifications.map((n) => {
            const inner = (
              <div
                className={`panel flex items-start justify-between gap-3 p-4 ${
                  n.readAt ? "opacity-60" : ""
                }`}
              >
                <span className="text-sm text-[color:var(--color-parchment)]">
                  {!n.readAt ? (
                    <span
                      aria-hidden
                      className="mr-2 inline-block h-2 w-2 rounded-full bg-[color:var(--color-brass)] align-middle"
                    />
                  ) : null}
                  {n.message}
                </span>
                <span className="mono shrink-0 text-[0.65rem] text-[color:var(--color-faint)]">
                  {formatDate(n.createdAt)}
                </span>
              </div>
            );
            return (
              <li key={n.id}>
                {n.postId ? (
                  <Link href={`/posts/${n.postId}`}>{inner}</Link>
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
