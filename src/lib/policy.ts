// Pure access and workflow rules. No database or framework imports, so they
// can be unit tested directly. Callers load the data and enforce the result.
import type { PostStatus, Role } from "@prisma/client";

type Viewer = { id: string; role: Role };

/** Drafts are visible to their author and admins only. */
export function canViewPost(post: { status: PostStatus | string; authorId: string }, user: Viewer): boolean {
  return post.status !== "DRAFT" || post.authorId === user.id || user.role === "ADMIN";
}

/** Feedback (comments, ratings) only on entries others can see. */
export function canGiveFeedback(post: { status: PostStatus | string }): boolean {
  return post.status !== "DRAFT";
}

export type ReviewCheck = { ok: true } | { ok: false; reason: "self" | "status" | "note" };

/** A leader may review someone else's submitted entry; asking for changes needs a note. */
export function checkReview(
  post: { status: PostStatus | string; authorId: string },
  reviewerId: string,
  action: "APPROVE" | "REQUEST_CHANGES",
  note: string,
): ReviewCheck {
  if (post.authorId === reviewerId) return { ok: false, reason: "self" };
  if (post.status !== "SUBMITTED" && post.status !== "CHANGES_REQUESTED") return { ok: false, reason: "status" };
  if (action === "REQUEST_CHANGES" && !note.trim()) return { ok: false, reason: "note" };
  return { ok: true };
}

/** True when appointing `adding` new leaders would pass the cap. */
export function exceedsLeaderCap(currentOtherLeaders: number, adding: number, cap: number): boolean {
  return adding > 0 && currentOtherLeaders + adding > cap;
}

/** Upload pathnames must sit in the uploader's own folder. */
export function isOwnUploadPath(userId: string, pathname: string): boolean {
  return pathname.startsWith(`uploads/${userId}/`) && !pathname.includes("..");
}

/** Strips CR/LF so user text can't add email headers. */
export function oneLine(value: string, max = 200): string {
  return value.replace(/[\r\n]+/g, " ").slice(0, max);
}

/**
 * Blobs under uploads/<userId>/ that no attachment references, whose owner is a
 * user in this database, and that are older than the grace window.
 */
export function selectOrphanBlobs(
  blobs: { pathname: string; uploadedAt: Date }[],
  referenced: Set<string>,
  knownUsers: Set<string>,
  now: number,
  graceMs: number,
): string[] {
  return blobs
    .filter((b) => {
      const [root, userId] = b.pathname.split("/");
      return root === "uploads" && knownUsers.has(userId) && !referenced.has(b.pathname);
    })
    .filter((b) => now - b.uploadedAt.getTime() > graceMs)
    .map((b) => b.pathname);
}

/** True when the cron request carries the shared secret. Fails closed if the secret is unset. */
export function isCronAuthorized(authorization: string | null, secret: string | undefined): boolean {
  return Boolean(secret) && secret!.length >= 16 && authorization === `Bearer ${secret}`;
}
