import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="eyebrow">404</p>
      <h1 className="display-md">That page isn&apos;t here.</h1>
      <p className="text-sm text-fg-2">The entry may have been deleted, or the link is wrong.</p>
      <Link href="/" className="btn btn-primary">
        Back to the vault
      </Link>
    </main>
  );
}
