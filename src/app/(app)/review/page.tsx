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

  const waiting = posts.filter((p) => p.status === "SUBMITTED" && p.authorId !== user.id);
  const sentBack = posts.filter((p) => p.status === "CHANGES_REQUESTED");
  const mine = posts.filter((p) => p.status === "SUBMITTED" && p.authorId === user.id);

  return (
    <div className="flex flex-col gap-10">
      <header className="flex max-w-2xl flex-col gap-2">
        <h1 className="display-lg">Waiting for review.</h1>
        <p className="text-fg-2">
          Approve it or send it back with a note. You can&apos;t review your own entries. Oldest first.
        </p>
      </header>

      {waiting.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-dialog)] bg-surface-2 px-6 py-12 text-center">
          <p className="display-sm">You&apos;re all caught up.</p>
          <p className="text-sm text-fg-2">New submissions show up here.</p>
        </div>
      ) : (
        <Grid posts={waiting.map(toCard)} />
      )}

      {sentBack.length > 0 ? (
        <Section title="Sent back to the author" posts={sentBack.map(toCard)} />
      ) : null}
      {mine.length > 0 ? (
        <Section title="Your entries (the other leader reviews these)" posts={mine.map(toCard)} />
      ) : null}
    </div>
  );
}

function Grid({ posts }: { posts: PostCardData[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </div>
  );
}

function Section({ title, posts }: { title: string; posts: PostCardData[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="eyebrow">{title}</h2>
      <Grid posts={posts} />
    </section>
  );
}
