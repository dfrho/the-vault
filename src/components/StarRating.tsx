"use client";

import { useState, useTransition } from "react";
import { ratePost } from "@/app/actions/ratings";

function Star({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-full w-full"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.6}
      aria-hidden="true"
    >
      <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.7 1.2 6.6L12 17.9 6.1 20.8l1.2-6.6L2.5 9.5l6.6-.9L12 2.5z" />
    </svg>
  );
}

/** Interactive star rating with an average summary. */
export function StarRating({
  postId,
  average,
  count,
  userStars,
  interactive = true,
}: {
  postId: string;
  average: number;
  count: number;
  userStars: number;
  interactive?: boolean;
}) {
  const [hover, setHover] = useState(0);
  const [current, setCurrent] = useState(userStars);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const shown = hover || current;

  function submit(stars: number) {
    if (!interactive || isPending) return;
    setError(null);
    setCurrent(stars);
    startTransition(async () => {
      const res = await ratePost(postId, stars);
      if (!res.ok) setError(res.error ?? "Could not save your rating.");
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3">
        <div
          className="flex items-center gap-0.5 text-[color:var(--color-brass)]"
          onMouseLeave={() => setHover(0)}
          role={interactive ? "radiogroup" : undefined}
          aria-label="Rating out of 5 stars"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              disabled={!interactive || isPending}
              onMouseEnter={() => interactive && setHover(n)}
              onClick={() => submit(n)}
              className={`h-6 w-6 transition-transform ${
                interactive ? "hover:scale-110 cursor-pointer" : "cursor-default"
              } ${n <= shown ? "opacity-100" : "opacity-30"}`}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              aria-checked={interactive ? current === n : undefined}
              role={interactive ? "radio" : undefined}
            >
              <Star filled={n <= shown} />
            </button>
          ))}
        </div>
        <span className="mono text-sm text-[color:var(--color-muted)]">
          {count > 0 ? `${average.toFixed(1)} · ${count}` : "no ratings yet"}
        </span>
      </div>
      {interactive && current > 0 ? (
        <span className="mono text-xs text-[color:var(--color-faint)]">
          your rating: {current}★
        </span>
      ) : null}
      {error ? (
        <span className="mono text-xs text-[color:var(--color-danger)]">{error}</span>
      ) : null}
    </div>
  );
}
