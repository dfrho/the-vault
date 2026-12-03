import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser, isLeader } from "@/lib/authz";
import { averageStars } from "@/lib/posts";
import { PostCard, type PostCardData } from "@/components/PostCard";

export default async function ReviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isLeader(user.role)) redirect("/");

  const posts = await prisma.post.findMany({
    where: { status: { in: ["SUBMITTED", "CHANGES_REQUESTED"] } },
    orderBy: { createdAt: "asc" },
    include: {
      author: { select: { name: true } },
      approvedBy: { select: { name: true } },
      ratings: { select: { stars: true } },
      _count: { select: { comments: true } },
    },
  });

  const mine = posts.filter((p) => p.authorId === user.id);
  const others = posts.filter((p) => p.authorId !== user.id);

  const toCard = (p: (typeof posts)[number]): PostCardData => ({
    id: p.id,
    serial: p.serial,
    type: p.type,
    title: p.title,
    summary: p.summary,
    tags: p.tags,
    status: p.status,
    authorName: p.author.name,
    approvedByName: p.approvedBy?.name ?? null,
    avgStars: averageStars(p.ratings),
    ratingCount: p.ratings.length,
    commentCount: p._count.comments,
  });

  return (
    <div className="flex flex-col gap-8">
      <header className="border-b border-[color:var(--color-line)] pb-6">
        <p className="eyebrow">Leader queue</p>
        <h1 className="display mt-1 text-3xl font-700 tracking-tight">
          Awaiting review
        </h1>
        <p className="mt-2 text-[color:var(--color-muted)]">
          Approve entries or send them back with a note. Either leader can
          approve — you can&apos;t review your own submissions.
        </p>
      </header>

      {others.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="display text-lg">Queue is clear</p>
          <p className="mt-1 text-sm text-[color:var(--color-muted)]">
            Nothing is waiting on your review right now.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((p) => (
            <PostCard key={p.id} post={toCard(p)} />
          ))}
        </div>
      )}

      {mine.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="eyebrow">Your own submissions (the other leader reviews)</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((p) => (
              <PostCard key={p.id} post={toCard(p)} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
