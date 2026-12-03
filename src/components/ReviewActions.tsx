"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reviewPost } from "@/app/actions/reviews";

/** Leader-only approve / request-changes controls. */
export function ReviewActions({
  postId,
  isOwnPost,
}: {
  postId: string;
  isOwnPost: boolean;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (isOwnPost) {
    return (
      <p className="mono text-xs text-[color:var(--color-faint)]">
        This is your submission — the other leader must review it.
      </p>
    );
  }

  function run(action: "APPROVE" | "REQUEST_CHANGES") {
    setError(null);
    const fd = new FormData();
    fd.set("postId", postId);
    fd.set("action", action);
    fd.set("note", note);
    startTransition(async () => {
      const res = await reviewPost(fd);
      if (!res.ok) {
        setError(res.error ?? "Could not submit review.");
        return;
      }
      setNote("");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <textarea
        className="field resize-y"
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional note on approval — required when requesting changes."
        maxLength={5000}
      />
      {error ? (
        <span className="mono text-xs text-[color:var(--color-danger)]">{error}</span>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn btn-approve"
          disabled={isPending}
          onClick={() => run("APPROVE")}
        >
          {isPending ? "Working…" : "Approve"}
        </button>
        <button
          type="button"
          className="btn btn-danger"
          disabled={isPending}
          onClick={() => run("REQUEST_CHANGES")}
        >
          Request changes
        </button>
      </div>
    </div>
  );
}
