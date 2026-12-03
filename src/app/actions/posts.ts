"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/authz";
import { postInputSchema } from "@/lib/validation";
import { notify, postUrl } from "@/lib/notifications";
import { deleteBlobs, verifyUploads } from "@/lib/attachments";
import { adminEmail } from "@/lib/access";

export type ActionResult = { ok: boolean; error?: string; postId?: string };

function parseTags(raw: string | null): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ).slice(0, 12);
}

async function notifyLeadersOfSubmission(
  postId: string,
  title: string,
  authorId: string,
) {
  // Recipients come from the allowlist (the source of truth), not User.role.
  const reviewerEmails = (
    await prisma.allowlistEntry.findMany({
      where: { designatedRole: { in: ["LEADER", "ADMIN"] } },
      select: { email: true },
    })
  ).map((e) => e.email);
  if (adminEmail()) reviewerEmails.push(adminEmail());
  const leaders = await prisma.user.findMany({
    where: { email: { in: reviewerEmails }, id: { not: authorId } },
    select: { id: true },
  });
  await notify({
    userIds: leaders.map((l) => l.id),
    type: "POST_SUBMITTED",
    postId,
    message: `New entry waiting for review: "${title}".`,
    email: {
      subject: `Review needed: ${title}`,
      content: {
        preview: `"${title}" is waiting for review.`,
        heading: "An entry is waiting for review.",
        lines: [`"${title}" was just submitted. Approve it or send it back with a note.`],
        cta: { label: "Open the entry", href: postUrl(postId) },
      },
    },
  });
}

export async function createPost(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();

  const parsed = postInputSchema.safeParse({
    type: formData.get("type"),
    title: formData.get("title"),
    summary: formData.get("summary"),
    markdownBody: formData.get("markdownBody"),
    tags: parseTags(formData.get("tags") as string | null),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const isDraft = formData.get("intent") === "draft";

  let attachments;
  try {
    attachments = await verifyUploads(user.id, formData.get("uploads"));
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }

  const post = await prisma.post.create({
    data: {
      ...parsed.data,
      status: isDraft ? "DRAFT" : "SUBMITTED",
      authorId: user.id,
      attachments: { create: attachments },
    },
  });

  if (!isDraft) {
    await notifyLeadersOfSubmission(post.id, post.title, user.id);
  }

  revalidatePath("/");
  return { ok: true, postId: post.id };
}

export async function updatePost(
  postId: string,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return { ok: false, error: "That entry no longer exists." };
  if (post.authorId !== user.id && user.role !== "ADMIN") {
    return { ok: false, error: "You can only edit your own entries." };
  }

  const parsed = postInputSchema.safeParse({
    type: formData.get("type"),
    title: formData.get("title"),
    summary: formData.get("summary"),
    markdownBody: formData.get("markdownBody"),
    tags: parseTags(formData.get("tags") as string | null),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  let newAttachments;
  try {
    newAttachments = await verifyUploads(user.id, formData.get("uploads"));
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const removeIds = (formData.getAll("removeAttachmentIds") as string[]).filter(
    Boolean,
  );

  // Editing an approved post sends it back into review.
  const wasApproved = post.status === "APPROVED";
  const isDraft = formData.get("intent") === "draft";
  const nextStatus = isDraft ? "DRAFT" : "SUBMITTED";

  const removed = removeIds.length
    ? await prisma.attachment.findMany({
        where: { id: { in: removeIds }, postId },
        select: { pathname: true },
      })
    : [];

  await prisma.$transaction(async (tx) => {
    if (removeIds.length) {
      await tx.attachment.deleteMany({
        where: { id: { in: removeIds }, postId },
      });
    }
    await tx.post.update({
      where: { id: postId },
      data: {
        ...parsed.data,
        status: nextStatus,
        ...(wasApproved || post.status === "APPROVED"
          ? { approvedById: null, approvedAt: null }
          : {}),
        attachments: newAttachments.length
          ? { create: newAttachments }
          : undefined,
      },
    });
  });

  await deleteBlobs(removed.map((a) => a.pathname));

  if (!isDraft) {
    await notifyLeadersOfSubmission(post.id, parsed.data.title, user.id);
  }

  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);
  return { ok: true, postId };
}

export async function deletePost(postId: string): Promise<ActionResult> {
  const user = await requireUser();
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return { ok: false, error: "That entry no longer exists." };
  if (post.authorId !== user.id && user.role !== "ADMIN") {
    return { ok: false, error: "You can only delete your own entries." };
  }
  const files = await prisma.attachment.findMany({
    where: { postId },
    select: { pathname: true },
  });
  await prisma.post.delete({ where: { id: postId } });
  await deleteBlobs(files.map((a) => a.pathname));
  revalidatePath("/");
  redirect("/");
}
