import Link from "next/link";
import type { PostStatus, PostType } from "@prisma/client";
import { MessageSquare, Star } from "lucide-react";
import { catalogId, typeMeta } from "@/lib/posts";
import { StatusBadge } from "@/components/StatusBadge";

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
      className="panel group relative flex flex-col gap-3 overflow-hidden p-5 transition-shadow hover:shadow-[var(--shadow-float)]"
    >
      {/* type rule */}
      <span aria-hidden className="absolute inset-y-0 left-0 w-0.5" style={{ backgroundColor: t.colorVar }} />

      <div className="flex items-center justify-between gap-3">
        <span className="mono text-xs" style={{ color: t.colorVar }}>
          {catalogId(post.type, post.serial)} · {t.label}
        </span>
        <StatusBadge status={post.status} by={post.approvedByName} />
      </div>

      <h3 className="display-sm text-fg group-hover:underline group-hover:underline-offset-4">
        {post.title}
      </h3>

      <p className="line-clamp-3 text-sm leading-5 text-fg-2">{post.summary}</p>

      {post.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {post.tags.slice(0, 5).map((tag) => (
            <span key={tag} className="badge badge-draft mono font-normal">
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-fg-3">
        <span className="truncate">{post.authorName ?? "Unknown"}</span>
        <span className="mono flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Star aria-hidden size={12} />
            <span className="sr-only">Average rating</span>
            {post.ratingCount > 0 ? post.avgStars.toFixed(1) : "None"}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare aria-hidden size={12} />
            <span className="sr-only">Comments</span>
            {post.commentCount}
          </span>
        </span>
      </div>
    </Link>
  );
}
