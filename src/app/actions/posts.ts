"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/authz";
import { postInputSchema } from "@/lib/validation";
import { notify, postUrl } from "@/lib/notifications";

const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 5_242_880);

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

async function readAttachments(
  files: File[],
): Promise<
  {
    filename: string;
    mimeType: string;
    sizeBytes: number;
    data: Uint8Array<ArrayBuffer>;
  }[]
> {
  const out = [];
  for (const file of files) {
    if (!file || file.size === 0) continue;
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error(
        `"${file.name}" is larger than the ${(MAX_UPLOAD_BYTES / 1_048_576).toFixed(0)} MB limit.`,
      );
    }
    // Copy into a fresh ArrayBuffer so the type is Uint8Array<ArrayBuffer>,
    // which is what Prisma's Bytes input expects.
    const src = new Uint8Array(await file.arrayBuffer());
    const data = new Uint8Array(new ArrayBuffer(src.byteLength));
    data.set(src);
    out.push({
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      data,
    });
  }
  return out;
}

async function notifyLeadersOfSubmission(
  postId: string,
  title: string,
  authorId: string,
) {
  const leaders = await prisma.user.findMany({
    where: { role: { in: ["LEADER", "ADMIN"] }, id: { not: authorId } },
    select: { id: true },
  });
  await notify({
    userIds: leaders.map((l) => l.id),
    type: "POST_SUBMITTED",
    postId,
    message: `New submission awaiting review: "${title}"`,
    email: {
      subject: `[The Vault] Review needed: ${title}`,
      html: `<p>A new contribution needs your review.</p><p><a href="${postUrl(postId)}">Open "${title}"</a></p>`,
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
    attachments = await readAttachments(formData.getAll("files") as File[]);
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
  if (!post) return { ok: false, error: "Post not found." };
  if (post.authorId !== user.id && user.role !== "ADMIN") {
    return { ok: false, error: "You can only edit your own posts." };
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
    newAttachments = await readAttachments(formData.getAll("files") as File[]);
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
  if (!post) return { ok: false, error: "Post not found." };
  if (post.authorId !== user.id && user.role !== "ADMIN") {
    return { ok: false, error: "You can only delete your own posts." };
  }
  await prisma.post.delete({ where: { id: postId } });
  revalidatePath("/");
  redirect("/");
}
