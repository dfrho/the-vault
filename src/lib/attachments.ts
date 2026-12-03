import "server-only";
import { del, head } from "@vercel/blob";
import { z } from "zod";
import { MAX_FILES_PER_ENTRY, MAX_UPLOAD_BYTES, uploadPrefix } from "@/lib/constants";

// What the browser reports after a client upload. Only the pathname is trusted
// after we check it; size and type come from Blob itself (head()).
const uploadedSchema = z
  .array(
    z.object({
      pathname: z.string().min(1).max(512),
      filename: z.string().trim().min(1).max(200),
    }),
  )
  .max(MAX_FILES_PER_ENTRY);

export type VerifiedAttachment = {
  pathname: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
};

export async function verifyUploads(
  userId: string,
  raw: FormDataEntryValue | null,
): Promise<VerifiedAttachment[]> {
  if (!raw) return [];
  let json: unknown;
  try {
    json = JSON.parse(String(raw));
  } catch {
    json = null;
  }
  const parsed = uploadedSchema.safeParse(json);
  if (!parsed.success) throw new Error("The file list was invalid. Remove the files and add them again.");

  const prefix = uploadPrefix(userId);
  const out: VerifiedAttachment[] = [];
  for (const item of parsed.data) {
    if (!item.pathname.startsWith(prefix) || item.pathname.includes("..")) {
      throw new Error(`"${item.filename}" wasn't uploaded by you. Add it again.`);
    }
    const meta = await head(item.pathname);
    if (meta.size > MAX_UPLOAD_BYTES) {
      await del(item.pathname);
      throw new Error(`"${item.filename}" is over ${Math.round(MAX_UPLOAD_BYTES / 1_048_576)} MB.`);
    }
    out.push({
      pathname: meta.pathname,
      filename: item.filename,
      mimeType: meta.contentType || "application/octet-stream",
      sizeBytes: meta.size,
    });
  }
  return out;
}

/** Deletes blobs; failures are logged, never thrown (the DB row is already gone). */
export async function deleteBlobs(pathnames: string[]): Promise<void> {
  if (pathnames.length === 0) return;
  try {
    await del(pathnames);
  } catch (e) {
    console.error(JSON.stringify({ event: "blob_delete_failed", count: pathnames.length, error: (e as Error).name }));
  }
}
