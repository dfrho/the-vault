"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="display-md">Something went wrong.</h1>
      <p className="text-sm text-fg-2">The page didn&apos;t load. Try again, or go back to the vault.</p>
      <div className="flex gap-2">
        <button type="button" className="btn btn-primary" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn btn-ghost">
          Back to the vault
        </Link>
      </div>
    </main>
  );
}
