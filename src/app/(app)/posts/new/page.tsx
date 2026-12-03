import { PostForm } from "@/components/PostForm";
import { requireUser } from "@/lib/authz";

export default async function NewPostPage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 border-b border-[color:var(--color-line)] pb-4">
        <p className="eyebrow">New entry</p>
        <h1 className="display mt-1 text-2xl font-700">Contribute to the vault</h1>
        <p className="mt-2 text-sm text-[color:var(--color-muted)]">
          Share a skill, prompt, or project. It&apos;ll be posted for the team to
          rate and comment on, and marked{" "}
          <span className="text-[color:var(--color-brass)]">Give your feedback</span>{" "}
          until a leader approves it.
        </p>
      </header>
      <PostForm userId={user.id} />
    </div>
  );
}
