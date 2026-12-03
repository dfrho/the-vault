import type { PostStatus, PostType } from "@prisma/client";

export const typeMeta: Record<
  PostType,
  { label: string; prefix: string; colorVar: string }
> = {
  SKILL: { label: "Skill", prefix: "SKL", colorVar: "var(--color-skill)" },
  PROMPT: { label: "Prompt", prefix: "PRM", colorVar: "var(--color-prompt)" },
  PROJECT: { label: "Project", prefix: "PRJ", colorVar: "var(--color-project)" },
};

/** Catalog number, e.g. SKL·014. */
export function catalogId(type: PostType, serial: number): string {
  return `${typeMeta[type].prefix}·${String(serial).padStart(3, "0")}`;
}

export const statusMeta: Record<
  PostStatus,
  { label: string; stampClass: string }
> = {
  DRAFT: { label: "Draft", stampClass: "stamp-draft" },
  SUBMITTED: { label: "Give your feedback", stampClass: "stamp-feedback" },
  CHANGES_REQUESTED: { label: "Changes requested", stampClass: "stamp-changes" },
  APPROVED: { label: "Approved", stampClass: "stamp-approved" },
};

export function formatDate(d: Date | string): string {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function averageStars(ratings: { stars: number }[]): number {
  if (ratings.length === 0) return 0;
  return ratings.reduce((s, r) => s + r.stars, 0) / ratings.length;
}
