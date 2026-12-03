import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/authz";
import { PostForm } from "@/components/PostForm";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      attachments: { select: { id: true, filename: true, sizeBytes: true } },
    },
  });
  if (!post) notFound();
  if (post.authorId !== user.id && user.role !== "ADMIN") redirect(`/posts/${id}`);

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 border-b border-[color:var(--color-line)] pb-4">
        <p className="eyebrow">Editing</p>
        <h1 className="display mt-1 text-2xl font-700">Revise your entry</h1>
        <p className="mt-2 text-sm text-[color:var(--color-muted)]">
          Saving sends this back into review — an approved entry returns to{" "}
          <span className="text-[color:var(--color-brass)]">Give your feedback</span>{" "}
          when edited.
        </p>
      </header>
      <PostForm
        userId={user.id}
        initial={{
          id: post.id,
          type: post.type,
          title: post.title,
          summary: post.summary,
          markdownBody: post.markdownBody,
          tags: post.tags,
          attachments: post.attachments,
        }}
      />
    </div>
  );
}
