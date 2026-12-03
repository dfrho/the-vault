"use client";

import { useState, useTransition } from "react";
import { deletePost } from "@/app/actions/posts";

export function DeletePostButton({ postId }: { postId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button
        type="button"
        className="btn btn-danger"
        onClick={() => setConfirming(true)}
      >
        Delete
      </button>
    );
  }

  return (
    <span className="flex items-center gap-2">
      <span className="mono text-xs text-[color:var(--color-muted)]">Sure?</span>
      <button
        type="button"
        className="btn btn-danger"
        disabled={isPending}
        onClick={() => startTransition(async () => void (await deletePost(postId)))}
      >
        {isPending ? "Deleting…" : "Yes, delete"}
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => setConfirming(false)}
      >
        Cancel
      </button>
    </span>
  );
}
