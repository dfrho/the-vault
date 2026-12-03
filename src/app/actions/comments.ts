"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { canViewPost, requireUser } from "@/lib/authz";
import { canGiveFeedback } from "@/lib/policy";
import { commentSchema } from "@/lib/validation";
import { notify } from "@/lib/notifications";

export async function addComment(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();

  const parsed = commentSchema.safeParse({
    postId: formData.get("postId"),
    parentId: (formData.get("parentId") as string) || null,
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid comment." };
  }

  const post = await prisma.post.findUnique({
    where: { id: parsed.data.postId },
    select: { authorId: true, title: true, status: true },
  });
  if (!post || !canViewPost(post, user)) return { ok: false, error: "That entry no longer exists." };
  if (!canGiveFeedback(post)) return { ok: false, error: "Drafts can't get feedback yet." };

  if (parsed.data.parentId) {
    const parent = await prisma.comment.findUnique({
      where: { id: parsed.data.parentId },
      select: { postId: true },
    });
    if (!parent || parent.postId !== parsed.data.postId) {
      return { ok: false, error: "That comment no longer exists." };
    }
  }

  await prisma.comment.create({
    data: {
      postId: parsed.data.postId,
      parentId: parsed.data.parentId ?? null,
      body: parsed.data.body,
      authorId: user.id,
    },
  });

  // Notify the post author (unless they're commenting on their own post).
  if (post.authorId !== user.id) {
    await notify({
      userIds: [post.authorId],
      type: "NEW_COMMENT",
      postId: parsed.data.postId,
      message: `${user.name ?? "A teammate"} commented on "${post.title}".`,
    });
  }

  revalidatePath(`/posts/${parsed.data.postId}`);
  return { ok: true };
}

export async function deleteComment(
  commentId: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { authorId: true, postId: true },
  });
  if (!comment) return { ok: false, error: "That comment no longer exists." };
  if (comment.authorId !== user.id && user.role !== "ADMIN") {
    return { ok: false, error: "You can only delete your own comments." };
  }
  await prisma.comment.delete({ where: { id: commentId } });
  revalidatePath(`/posts/${comment.postId}`);
  return { ok: true };
}
