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
  if (!post) return { ok: false, error: "That entry no longer exists." };

  // A leader cannot approve or gate their own submission.
  if (post.authorId === leader.id) {
    return {
      ok: false,
      error: "You can't review your own entry. The other leader can.",
    };
  }

  if (action === "REQUEST_CHANGES" && !note.trim()) {
    return { ok: false, error: "Tell the author what to change. A note is required." };
  }

  if (post.status !== "SUBMITTED" && post.status !== "CHANGES_REQUESTED") {
    return { ok: false, error: "Only submitted entries can be reviewed." };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.post.updateMany({
      where: {
        id: postId,
        status: { in: ["SUBMITTED", "CHANGES_REQUESTED"] },
        authorId: { not: leader.id },
      },
      data:
        action === "APPROVE"
          ? { status: "APPROVED", approvedById: leader.id, approvedAt: new Date() }
          : { status: "CHANGES_REQUESTED", approvedById: null, approvedAt: null },
    });
    if (res.count !== 1) return false;
    await tx.review.create({
      data: { postId, reviewerId: leader.id, action, note: note || null },
    });
    return true;
  });
  if (!updated) {
    return { ok: false, error: "This entry changed while you were reviewing. Reload and try again." };
  }

  const leaderName = leader.name ?? "A leader";
  if (action === "APPROVE") {
    await notify({
      userIds: [post.authorId],
      type: "POST_APPROVED",
      postId,
      message: `${leaderName} approved "${post.title}".`,
      email: {
        subject: `Approved: ${post.title}`,
        content: {
          preview: `${leaderName} approved "${post.title}".`,
          heading: "Your entry was approved.",
          lines: [`${leaderName} approved "${post.title}". It now shows as approved in the vault.`],
          quote: note || null,
          cta: { label: "View the entry", href: postUrl(postId) },
        },
      },
    });
  } else {
    await notify({
      userIds: [post.authorId],
      type: "CHANGES_REQUESTED",
      postId,
      message: `${leaderName} asked for changes on "${post.title}".`,
      email: {
        subject: `Changes requested: ${post.title}`,
        content: {
          preview: `${leaderName} asked for changes on "${post.title}".`,
          heading: "Changes requested.",
          lines: [`${leaderName} asked for changes on "${post.title}":`],
          quote: note,
          cta: { label: "Revise the entry", href: postUrl(postId) },
        },
      },
    });
  }

  revalidatePath("/review");
  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);
  return { ok: true };
}
