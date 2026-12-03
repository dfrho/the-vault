"use client";

import { useState, useTransition } from "react";
import { addComment, deleteComment } from "@/app/actions/comments";
import { formatDate } from "@/lib/posts";

export type CommentNode = {
  id: string;
  body: string;
  authorId: string;
  authorName: string | null;
  createdAt: string;
  replies: CommentNode[];
};

export function CommentThread({
  postId,
  comments,
  currentUserId,
  canModerate,
}: {
  postId: string;
  comments: CommentNode[];
  currentUserId: string;
  canModerate: boolean;
}) {
  return (
    <div className="flex flex-col gap-5">
      <CommentForm postId={postId} />
      {comments.length === 0 ? (
        <p className="text-sm text-fg-3">No feedback yet. Ask a question or say how you used it.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {comments.map((c) => (
            <Comment
              key={c.id}
              node={c}
              postId={postId}
              currentUserId={currentUserId}
              canModerate={canModerate}
              depth={0}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function Comment({
  node,
  postId,
  currentUserId,
  canModerate,
  depth,
}: {
  node: CommentNode;
  postId: string;
  currentUserId: string;
  canModerate: boolean;
  depth: number;
}) {
  const [replying, setReplying] = useState(false);
  const [isPending, startTransition] = useTransition();
  const mine = node.authorId === currentUserId;

  return (
    <li
      className={depth > 0 ? "border-l border-border pl-4" : undefined}
    >
      <div className="panel p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-sm">
          <span className="font-medium">{node.authorName ?? "Unknown"}</span>
          <span className="text-xs text-fg-3">{formatDate(node.createdAt)}</span>
        </div>
        <p className="whitespace-pre-wrap text-sm leading-6 text-fg">
          {node.body}
        </p>
        <div className="-mb-1 mt-1 flex gap-1">
          {depth < 4 ? (
            <button
              type="button"
              className="btn btn-link btn-sm text-xs"
              aria-expanded={replying}
              onClick={() => setReplying((r) => !r)}
            >
              {replying ? "Cancel" : "Reply"}
            </button>
          ) : null}
          {mine || canModerate ? (
            <button
              type="button"
              disabled={isPending}
              className="btn btn-link btn-sm text-xs hover:text-changes-fg"
              onClick={() =>
                startTransition(async () => {
                  await deleteComment(node.id);
                })
              }
            >
              Delete
            </button>
          ) : null}
        </div>
      </div>

      {replying ? (
        <div className="mt-2 pl-4">
          <CommentForm
            postId={postId}
            parentId={node.id}
            onDone={() => setReplying(false)}
            compact
          />
        </div>
      ) : null}

      {node.replies.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-3">
          {node.replies.map((child) => (
            <Comment
              key={child.id}
              node={child}
              postId={postId}
              currentUserId={currentUserId}
              canModerate={canModerate}
              depth={depth + 1}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function CommentForm({
  postId,
  parentId,
  onDone,
  compact,
}: {
  postId: string;
  parentId?: string;
  onDone?: () => void;
  compact?: boolean;
}) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setError(null);
    const fd = new FormData();
    fd.set("postId", postId);
    if (parentId) fd.set("parentId", parentId);
    fd.set("body", body);
    startTransition(async () => {
      const res = await addComment(fd);
      if (!res.ok) {
        setError(res.error ?? "Your comment didn't post. Try again.");
        return;
      }
      setBody("");
      onDone?.();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <textarea
        className="field resize-y"
        rows={compact ? 2 : 3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        aria-label={parentId ? "Your reply" : "Your feedback"}
        placeholder={parentId ? "Write a reply" : "Share feedback or ask a question"}
        maxLength={5000}
      />
      {error ? (
        <span role="alert" className="text-xs text-changes-fg">
          {error}
        </span>
      ) : null}
      <div>
        <button
          type="submit"
          className={`btn btn-sm ${parentId ? "btn-ghost" : "btn-primary"}`}
          disabled={isPending || !body.trim()}
        >
          {isPending ? "Posting..." : parentId ? "Post reply" : "Post feedback"}
        </button>
      </div>
    </form>
  );
}
