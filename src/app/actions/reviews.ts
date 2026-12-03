"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireLeader } from "@/lib/authz";
import { reviewSchema } from "@/lib/validation";
import { notify, postUrl } from "@/lib/notifications";

export async function reviewPost(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const leader = await requireLeader();

  const parsed = reviewSchema.safeParse({
    postId: formData.get("postId"),
    action: formData.get("action"),
    note: (formData.get("note") as string) || "",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid review." };
  }
  const { postId, action, note } = parsed.data;

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { authorId: true, title: true, status: true },
  });
  if (!post) return { ok: false, error: "Post not found." };

  // A leader cannot approve or gate their own submission.
  if (post.authorId === leader.id) {
    return {
      ok: false,
      error: "You can't review your own post — the other leader must.",
    };
  }

  if (action === "REQUEST_CHANGES" && !note.trim()) {
    return { ok: false, error: "Add a note so the author knows what to change." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.review.create({
      data: { postId, reviewerId: leader.id, action, note: note || null },
    });
    await tx.post.update({
      where: { id: postId },
      data:
        action === "APPROVE"
          ? { status: "APPROVED", approvedById: leader.id, approvedAt: new Date() }
          : { status: "CHANGES_REQUESTED", approvedById: null, approvedAt: null },
    });
  });

  if (action === "APPROVE") {
    await notify({
      userIds: [post.authorId],
      type: "POST_APPROVED",
      postId,
      message: `${leader.name ?? "A leader"} approved "${post.title}" 🎉`,
      email: {
        subject: `[The Vault] Approved: ${post.title}`,
        html: `<p>Good news — "${post.title}" was approved by ${leader.name ?? "a leader"}.</p><p><a href="${postUrl(postId)}">View it in the vault</a></p>`,
      },
    });
  } else {
    await notify({
      userIds: [post.authorId],
      type: "CHANGES_REQUESTED",
      postId,
      message: `${leader.name ?? "A leader"} requested changes on "${post.title}"`,
      email: {
        subject: `[The Vault] Changes requested: ${post.title}`,
        html: `<p>${leader.name ?? "A leader"} asked for changes on "${post.title}":</p><blockquote>${note}</blockquote><p><a href="${postUrl(postId)}">Open and revise</a></p>`,
      },
    });
  }

  revalidatePath("/review");
  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);
  return { ok: true };
}
