import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Pencil } from "lucide-react";
import { prisma } from "@/lib/db";
import { canViewPost, getCurrentUser, isLeader } from "@/lib/authz";
import { catalogId, typeMeta, formatDate, averageStars } from "@/lib/posts";
import { StatusBadge } from "@/components/StatusBadge";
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
  if (!canViewPost({ status: post.status, authorId: post.author.id }, user)) notFound();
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
      <Link href="/" className="btn btn-link -ml-1 self-start text-sm">
        <ArrowLeft aria-hidden size={14} />
        Back to the vault
      </Link>

      <header className="-mt-4 flex flex-col gap-4 border-b border-border pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="mono text-sm" style={{ color: t.colorVar }}>
            {catalogId(post.type, post.serial)} · {t.label}
          </span>
          <StatusBadge status={post.status} by={post.approvedBy?.name} />
        </div>
        <h1 className="display-lg">{post.title}</h1>
        <p className="text-lg leading-7 text-fg-2">{post.summary}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-3">
          <span>By {post.author.name ?? "Unknown"}</span>
          <span>Added {formatDate(post.createdAt)}</span>
          {post.approvedAt ? <span>Approved {formatDate(post.approvedAt)}</span> : null}
        </div>
        {post.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <span key={tag} className="badge badge-draft mono font-normal">
                {tag}
              </span>
            ))}
          </div>
        ) : null}
        {canEdit ? (
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href={`/posts/${post.id}/edit`} className="btn btn-ghost btn-sm">
              <Pencil aria-hidden size={14} />
              Edit
            </Link>
            <DeletePostButton postId={post.id} title={post.title} />
          </div>
        ) : null}
      </header>

      <MarkdownView>{post.markdownBody}</MarkdownView>

      {post.attachments.length > 0 ? (
        <section aria-labelledby="files-heading" className="flex flex-col gap-3">
          <h2 id="files-heading" className="eyebrow">
            Files
          </h2>
          <ul className="panel divide-y divide-border overflow-hidden">
            {post.attachments.map((a) => (
              <li key={a.id}>
                <a
                  href={`/api/attachments/${a.id}`}
                  className="flex min-h-11 items-center justify-between gap-3 px-4 text-sm hover:bg-surface-2"
                >
                  <span className="mono flex min-w-0 items-center gap-2">
                    <Download aria-hidden size={14} className="shrink-0 text-fg-3" />
                    <span className="truncate">{a.filename}</span>
                  </span>
                  <span className="mono shrink-0 text-xs text-fg-3">{formatSize(a.sizeBytes)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="rate-heading" className="panel flex flex-col gap-2 p-5">
        <h2 id="rate-heading" className="text-sm font-medium">
          Rate this entry
        </h2>
        <StarRating postId={post.id} average={avg} count={post.ratings.length} userStars={userStars} />
      </section>

      {canReview ? (
        <section aria-labelledby="review-heading" className="panel flex flex-col gap-3 p-5 shadow-[0_0_0_1px_var(--color-pending-fg)]">
          <div className="flex items-center justify-between gap-2">
            <h2 id="review-heading" className="text-sm font-medium">
              Leader review
            </h2>
            <span className="badge badge-pending">Needs review</span>
          </div>
          <ReviewActions postId={post.id} isOwnPost={isOwner} />
        </section>
      ) : null}

      {post.reviews.length > 0 ? (
        <section aria-labelledby="history-heading" className="flex flex-col gap-3">
          <h2 id="history-heading" className="eyebrow">
            Review history
          </h2>
          <ol className="flex flex-col gap-2">
            {post.reviews.map((r) => (
              <li key={r.id} className="panel flex flex-col gap-1 p-4 text-sm">
                <span className="flex flex-wrap items-center gap-2">
                  <span className={`badge ${r.action === "APPROVE" ? "badge-approved" : "badge-changes"}`}>
                    {r.action === "APPROVE" ? "Approved" : "Changes requested"}
                  </span>
                  <span className="text-fg-3">
                    {r.reviewer.name ?? "A leader"} · {formatDate(r.createdAt)}
                  </span>
                </span>
                {r.note ? <p className="whitespace-pre-wrap text-fg-2">{r.note}</p> : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section aria-labelledby="feedback-heading" className="flex flex-col gap-4 border-t border-border pt-8">
        <h2 id="feedback-heading" className="display-md">
          Feedback <span className="mono text-base font-normal text-fg-3">{post.comments.length}</span>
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

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
}
