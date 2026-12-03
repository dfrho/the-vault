import { z } from "zod";

export const postTypes = ["SKILL", "PROMPT", "PROJECT"] as const;

export const postInputSchema = z.object({
  type: z.enum(postTypes),
  title: z.string().trim().min(3, "Give it a title of at least 3 characters.").max(140),
  summary: z
    .string()
    .trim()
    .min(10, "Add a short summary (at least 10 characters).")
    .max(400),
  markdownBody: z
    .string()
    .trim()
    .min(1, "Add some content — markdown is welcome.")
    .max(100_000),
  tags: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
});

export type PostInput = z.infer<typeof postInputSchema>;

export const ratingSchema = z.object({
  postId: z.string().min(1),
  stars: z.number().int().min(1).max(5),
});

export const commentSchema = z.object({
  postId: z.string().min(1),
  parentId: z.string().min(1).optional().nullable(),
  body: z.string().trim().min(1, "Write something first.").max(5_000),
});

export const reviewSchema = z.object({
  postId: z.string().min(1),
  action: z.enum(["APPROVE", "REQUEST_CHANGES"]),
  note: z.string().trim().max(5_000).optional().default(""),
});

// Accepts a pasted list of emails (commas, spaces, or newlines) for bulk add.
export function parseEmailList(raw: string): string[] {
  const found = raw
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
  return Array.from(new Set(found));
}
