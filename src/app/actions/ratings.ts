"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { canViewPost, requireUser } from "@/lib/authz";
import { canGiveFeedback } from "@/lib/policy";
import { ratingSchema } from "@/lib/validation";
import { notify } from "@/lib/notifications";

export async function ratePost(
  postId: string,
  stars: number,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();

  const parsed = ratingSchema.safeParse({ postId, stars });
  if (!parsed.success) return { ok: false, error: "Pick a rating from 1 to 5." };

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { authorId: true, title: true, status: true },
  });
  if (!post || !canViewPost(post, user)) return { ok: false, error: "That entry no longer exists." };
  if (!canGiveFeedback(post)) return { ok: false, error: "Drafts can't get feedback yet." };

  const existing = await prisma.rating.findUnique({
    where: { postId_userId: { postId, userId: user.id } },
  });

  await prisma.rating.upsert({
    where: { postId_userId: { postId, userId: user.id } },
    update: { stars },
    create: { postId, userId: user.id, stars },
  });

  // Notify the author only on a first rating (avoid spam on re-rating).
  if (!existing && post.authorId !== user.id) {
    await notify({
      userIds: [post.authorId],
      type: "NEW_RATING",
      postId,
      message: `${user.name ?? "A teammate"} rated "${post.title}" ${stars} of 5.`,
    });
  }

  revalidatePath(`/posts/${postId}`);
  revalidatePath("/");
  return { ok: true };
}
