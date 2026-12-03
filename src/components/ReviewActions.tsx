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
      <p className="text-sm text-fg-2">This is your entry, so the other leader reviews it.</p>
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
        setError(res.error ?? "Your review didn't save. Try again.");
        return;
      }
      setNote("");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="review-note" className="label mb-0">
        Note to the author
      </label>
      <textarea
        id="review-note"
        className="field resize-y"
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional when approving. Required when you ask for changes."
        maxLength={5000}
      />
      {error ? (
        <span role="alert" className="text-sm text-changes-fg">
          {error}
        </span>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-approve"
          disabled={isPending}
          onClick={() => run("APPROVE")}
        >
          {isPending ? "Saving..." : "Approve"}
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
