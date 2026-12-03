import { PostForm } from "@/components/PostForm";
import { requireUser } from "@/lib/authz";

export default async function NewPostPage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="display-lg">Add an entry.</h1>
        <p className="text-fg-2">
          Share it with the team. It&apos;s open for feedback until a leader approves it.
        </p>
      </header>
      <PostForm userId={user.id} />
    </div>
  );
}
