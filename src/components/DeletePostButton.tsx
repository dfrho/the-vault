"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deletePost } from "@/app/actions/posts";

export function DeletePostButton({ postId, title }: { postId: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden size={14} />
        Delete
      </button>
    );
  }

  return (
    <div role="alertdialog" aria-label="Confirm delete" className="flex w-full flex-col gap-3 rounded-[var(--radius-card)] bg-changes-bg p-4 text-sm sm:w-auto">
      <p className="text-changes-fg">
        Delete &ldquo;{title}&rdquo;? Its files, ratings and comments go too. This can&apos;t be undone.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-sm bg-changes-fg text-surface"
          disabled={isPending}
          onClick={() => startTransition(async () => void (await deletePost(postId)))}
        >
          {isPending ? "Deleting..." : "Delete entry"}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" autoFocus onClick={() => setConfirming(false)}>
          Keep
        </button>
      </div>
    </div>
  );
}
