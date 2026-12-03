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
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="display-lg">Edit entry.</h1>
        <p className="text-fg-2">
          Saving sends it back for review. An approved entry goes back to open for feedback until a
          leader approves it again.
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
