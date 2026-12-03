import Link from "next/link";
import type { PostStatus, PostType } from "@prisma/client";
import { catalogId, typeMeta } from "@/lib/posts";
import { StatusStamp } from "@/components/StatusStamp";

export type PostCardData = {
  id: string;
  serial: number;
  type: PostType;
  title: string;
  summary: string;
  tags: string[];
  status: PostStatus;
  authorName: string | null;
  approvedByName: string | null;
  avgStars: number;
  ratingCount: number;
  commentCount: number;
};

export function PostCard({ post }: { post: PostCardData }) {
  const t = typeMeta[post.type];
  return (
    <Link
      href={`/posts/${post.id}`}
      className="group panel relative flex flex-col gap-3 overflow-hidden p-5 transition-colors hover:bg-[color:var(--color-panel-2)]"
    >
      {/* type spine */}
      <span
        aria-hidden
        className="absolute left-0 top-0 h-full w-1.5"
        style={{ backgroundColor: t.colorVar }}
      />
      <div className="flex items-start justify-between gap-3 pl-2">
        <div className="flex flex-col gap-1">
          <span className="mono text-xs" style={{ color: t.colorVar }}>
            {catalogId(post.type, post.serial)} · {t.label}
          </span>
          <h3 className="display text-lg font-600 leading-snug text-[color:var(--color-parchment)]">
            {post.title}
          </h3>
        </div>
        <StatusStamp status={post.status} by={post.approvedByName} />
      </div>

      <p className="pl-2 text-sm leading-relaxed text-[color:var(--color-muted)] line-clamp-3">
        {post.summary}
      </p>

      {post.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pl-2">
          {post.tags.slice(0, 5).map((tag) => (
            <span
              key={tag}
              className="mono rounded-full border border-[color:var(--color-line)] px-2 py-0.5 text-[0.65rem] text-[color:var(--color-faint)]"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[color:var(--color-line-soft)] pl-2 pt-3 text-xs text-[color:var(--color-faint)]">
        <span className="mono truncate">{post.authorName ?? "unknown"}</span>
        <span className="mono flex items-center gap-3">
          <span title="average rating">
            ★ {post.ratingCount > 0 ? post.avgStars.toFixed(1) : "—"}
          </span>
          <span title="comments">💬 {post.commentCount}</span>
        </span>
      </div>
    </Link>
  );
}
