import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser, isLeader } from "@/lib/authz";
import { catalogId, typeMeta, formatDate, averageStars } from "@/lib/posts";
import { StatusStamp } from "@/components/StatusStamp";
import { StarRating } from "@/components/StarRating";
import { MarkdownView } from "@/components/MarkdownView";
import { CommentThread, type CommentNode } from "@/components/CommentThread";
import { ReviewActions } from "@/components/ReviewActions";
import { DeletePostButton } from "@/components/DeletePostButton";

type FlatComment = {
  id: string;
  body: string;
  authorId: string;
  parentId: string | null;
  createdAt: Date;
  author: { name: string | null };
};

function nestComments(flat: FlatComment[]): CommentNode[] {
  const byId = new Map<string, CommentNode>();
  const roots: CommentNode[] = [];
  for (const c of flat) {
    byId.set(c.id, {
      id: c.id,
      body: c.body,
      authorId: c.authorId,
      authorName: c.author.name,
      createdAt: c.createdAt.toISOString(),
      replies: [],
    });
  }
  for (const c of flat) {
    const node = byId.get(c.id)!;
    if (c.parentId && byId.has(c.parentId)) {
      byId.get(c.parentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) notFound();

  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, name: true } },
      approvedBy: { select: { name: true } },
      attachments: {
        select: { id: true, filename: true, sizeBytes: true, mimeType: true },
      },
      ratings: { select: { stars: true, userId: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          body: true,
          authorId: true,
          parentId: true,
          createdAt: true,
          author: { select: { name: true } },
        },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { reviewer: { select: { name: true } } },
      },
    },
  });
  if (!post) notFound();

  const t = typeMeta[post.type];
  const isOwner = post.author.id === user.id;
  const canEdit = isOwner || user.role === "ADMIN";
  const userStars =
    post.ratings.find((r) => r.userId === user.id)?.stars ?? 0;
  const avg = averageStars(post.ratings);
  const canReview =
    isLeader(user.role) &&
    (post.status === "SUBMITTED" || post.status === "CHANGES_REQUESTED");
  const comments = nestComments(post.comments as FlatComment[]);

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-8">
      <Link
        href="/"
        className="mono text-xs uppercase tracking-wider text-[color:var(--color-muted)] hover:text-[color:var(--color-brass)]"
      >
        ← Back to the vault
      </Link>

      {/* header */}
      <header className="flex flex-col gap-4 border-b border-[color:var(--color-line)] pb-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <span className="mono text-sm" style={{ color: t.colorVar }}>
            {catalogId(post.type, post.serial)} · {t.label}
          </span>
          <StatusStamp status={post.status} by={post.approvedBy?.name} />
        </div>
        <h1 className="display text-3xl font-700 leading-tight tracking-tight">
          {post.title}
        </h1>
        <p className="text-[color:var(--color-muted)]">{post.summary}</p>
        <div className="mono flex flex-wrap gap-x-4 gap-y-1 text-xs text-[color:var(--color-faint)]">
          <span>by {post.author.name ?? "unknown"}</span>
          <span>added {formatDate(post.createdAt)}</span>
          {post.approvedAt ? (
            <span className="text-[color:var(--color-verdigris)]">
              approved {formatDate(post.approvedAt)}
            </span>
          ) : null}
        </div>
        {post.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="mono rounded-full border border-[color:var(--color-line)] px-2 py-0.5 text-[0.65rem] text-[color:var(--color-faint)]"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}
        {canEdit ? (
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href={`/posts/${post.id}/edit`} className="btn btn-ghost">
              Edit
            </Link>
            <DeletePostButton postId={post.id} />
          </div>
        ) : null}
      </header>

      {/* body */}
      <MarkdownView>{post.markdownBody}</MarkdownView>

      {/* attachments */}
      {post.attachments.length > 0 ? (
        <section className="panel p-5">
          <h2 className="eyebrow mb-3">Files</h2>
          <ul className="flex flex-col gap-2">
            {post.attachments.map((a) => (
              <li key={a.id}>
                <a
                  href={`/api/attachments/${a.id}`}
                  className="mono flex items-center justify-between gap-3 rounded border border-[color:var(--color-line)] px-3 py-2 text-xs text-[color:var(--color-parchment)] hover:border-[color:var(--color-brass)] hover:text-[color:var(--color-brass)]"
                >
                  <span className="truncate">↓ {a.filename}</span>
                  <span className="text-[color:var(--color-faint)]">
                    {(a.sizeBytes / 1024).toFixed(0)} KB
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* rating */}
      <section className="panel flex flex-col gap-2 p-5">
        <h2 className="eyebrow">Rate this entry</h2>
        <StarRating
          postId={post.id}
          average={avg}
          count={post.ratings.length}
          userStars={userStars}
        />
      </section>

      {/* review panel (leaders) */}
      {canReview ? (
        <section className="panel flex flex-col gap-3 border-[color:var(--color-brass)]/40 p-5">
          <h2 className="eyebrow text-[color:var(--color-brass)]">Leader review</h2>
          <ReviewActions postId={post.id} isOwnPost={isOwner} />
        </section>
      ) : null}

      {/* review history */}
      {post.reviews.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="eyebrow">Review history</h2>
          <ul className="flex flex-col gap-2">
            {post.reviews.map((r) => (
              <li
                key={r.id}
                className="panel flex flex-col gap-1 p-3 text-sm"
              >
                <span className="mono text-xs">
                  <span
                    style={{
                      color:
                        r.action === "APPROVE"
                          ? "var(--color-verdigris)"
                          : "var(--color-danger)",
                    }}
                  >
                    {r.action === "APPROVE" ? "Approved" : "Changes requested"}
                  </span>{" "}
                  <span className="text-[color:var(--color-faint)]">
                    by {r.reviewer.name ?? "leader"} · {formatDate(r.createdAt)}
                  </span>
                </span>
                {r.note ? (
                  <p className="text-[color:var(--color-muted)]">{r.note}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* comments */}
      <section className="flex flex-col gap-4">
        <h2 className="display text-xl font-700">
          Feedback{" "}
          <span className="mono text-sm font-normal text-[color:var(--color-faint)]">
            ({post.comments.length})
          </span>
        </h2>
        <CommentThread
          postId={post.id}
          comments={comments}
          currentUserId={user.id}
          canModerate={user.role === "ADMIN"}
        />
      </section>
    </article>
  );
}
