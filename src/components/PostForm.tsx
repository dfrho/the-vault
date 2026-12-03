"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import type { PostType } from "@prisma/client";
import { MarkdownView } from "@/components/MarkdownView";
import { typeMeta } from "@/lib/posts";
import { createPost, updatePost, type ActionResult } from "@/app/actions/posts";
import { MAX_FILES_PER_ENTRY, MAX_UPLOAD_BYTES, uploadPrefix } from "@/lib/constants";

type ExistingAttachment = { id: string; filename: string; sizeBytes: number };

export type PostFormInitial = {
  id?: string;
  type: PostType;
  title: string;
  summary: string;
  markdownBody: string;
  tags: string[];
  attachments?: ExistingAttachment[];
};

const TYPES: PostType[] = ["SKILL", "PROMPT", "PROJECT"];

export function PostForm({
  userId,
  initial,
}: {
  userId: string;
  initial?: PostFormInitial;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);

  const [type, setType] = useState<PostType>(initial?.type ?? "SKILL");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [body, setBody] = useState(initial?.markdownBody ?? "");
  const [tags, setTags] = useState(initial?.tags?.join(", ") ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [removeIds, setRemoveIds] = useState<string[]>([]);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const keptExisting = (initial?.attachments ?? []).filter(
    (a) => !removeIds.includes(a.id),
  );

  // Upload new files straight to Vercel Blob (private). The server action then
  // re-checks each pathname and reads size and type from Blob.
  async function uploadFiles(): Promise<{ pathname: string; filename: string }[]> {
    const out = [];
    for (const f of files) {
      const blob = await upload(`${uploadPrefix(userId)}${f.name}`, f, {
        access: "private",
        handleUploadUrl: "/api/blob/upload",
      });
      out.push({ pathname: blob.pathname, filename: f.name });
    }
    return out;
  }

  function buildFormData(
    intent: "submit" | "draft",
    uploads: { pathname: string; filename: string }[],
  ): FormData {
    const fd = new FormData();
    fd.set("type", type);
    fd.set("title", title);
    fd.set("summary", summary);
    fd.set("markdownBody", body);
    fd.set("tags", tags);
    fd.set("intent", intent);
    fd.set("uploads", JSON.stringify(uploads));
    for (const id of removeIds) fd.append("removeAttachmentIds", id);
    return fd;
  }

  function submit(intent: "submit" | "draft") {
    setError(null);
    startTransition(async () => {
      let uploads;
      try {
        uploads = await uploadFiles();
      } catch (e) {
        setError(`Upload failed: ${(e as Error).message}`);
        return;
      }
      const fd = buildFormData(intent, uploads);
      const res: ActionResult =
        isEdit && initial?.id
          ? await updatePost(initial.id, fd)
          : await createPost(fd);
      if (!res.ok) {
        setError(res.error ?? "Something went wrong.");
        return;
      }
      router.push(`/posts/${res.postId}`);
      router.refresh();
    });
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit("submit");
      }}
    >
      {/* type selector */}
      <div>
        <span className="label">Type</span>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`btn ${type === t ? "btn-primary" : "btn-ghost"}`}
              style={
                type === t
                  ? { backgroundColor: typeMeta[t].colorVar, color: "#241a08" }
                  : undefined
              }
            >
              {typeMeta[t].label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="title">
          Title
        </label>
        <input
          id="title"
          className="field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Frontend design skill for distinctive UI"
          maxLength={140}
        />
      </div>

      <div>
        <label className="label" htmlFor="summary">
          Summary
        </label>
        <textarea
          id="summary"
          className="field resize-y"
          rows={2}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="One or two lines on what this is and when to reach for it."
          maxLength={400}
        />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="label mb-0">Content (markdown)</span>
          <button
            type="button"
            className="mono text-xs uppercase tracking-wider text-[color:var(--color-muted)] hover:text-[color:var(--color-brass)]"
            onClick={() => setPreview((p) => !p)}
          >
            {preview ? "Edit" : "Preview"}
          </button>
        </div>
        {preview ? (
          <div className="panel min-h-40 p-4">
            {body.trim() ? (
              <MarkdownView>{body}</MarkdownView>
            ) : (
              <p className="text-[color:var(--color-faint)]">Nothing to preview yet.</p>
            )}
          </div>
        ) : (
          <textarea
            className="field min-h-64 resize-y font-mono text-sm"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={"# Overview\n\nExplain the skill / prompt / project, how to use it, and any gotchas."}
          />
        )}
      </div>

      <div>
        <label className="label" htmlFor="tags">
          Tags (comma separated)
        </label>
        <input
          id="tags"
          className="field"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="frontend, design, tailwind"
        />
      </div>

      {/* attachments */}
      <div>
        <span className="label">Files</span>
        {keptExisting.length > 0 ? (
          <ul className="mb-2 flex flex-col gap-1">
            {keptExisting.map((a) => (
              <li
                key={a.id}
                className="mono flex items-center justify-between gap-2 rounded border border-[color:var(--color-line)] px-3 py-1.5 text-xs"
              >
                <span className="truncate">
                  {a.filename}{" "}
                  <span className="text-[color:var(--color-faint)]">
                    ({(a.sizeBytes / 1024).toFixed(0)} KB)
                  </span>
                </span>
                <button
                  type="button"
                  className="text-[color:var(--color-danger)] hover:underline"
                  onClick={() => setRemoveIds((r) => [...r, a.id])}
                >
                  remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {files.length > 0 ? (
          <ul className="mb-2 flex flex-col gap-1">
            {files.map((f, i) => (
              <li
                key={`${f.name}-${i}`}
                className="mono flex items-center justify-between gap-2 rounded border border-[color:var(--color-line-soft)] px-3 py-1.5 text-xs text-[color:var(--color-muted)]"
              >
                <span className="truncate">
                  {f.name}{" "}
                  <span className="text-[color:var(--color-faint)]">
                    ({(f.size / 1024).toFixed(0)} KB)
                  </span>
                </span>
                <button
                  type="button"
                  className="text-[color:var(--color-danger)] hover:underline"
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                >
                  remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            const tooBig = picked.find((f) => f.size > MAX_UPLOAD_BYTES);
            if (tooBig) {
              setError(`"${tooBig.name}" is over ${MAX_UPLOAD_BYTES / 1_048_576} MB. Shrink it or link to it in the description.`);
            }
            const ok = picked.filter((f) => f.size <= MAX_UPLOAD_BYTES);
            setFiles((prev) => [...prev, ...ok].slice(0, MAX_FILES_PER_ENTRY));
            if (fileInputRef.current) fileInputRef.current.value = "";
          }}
        />
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => fileInputRef.current?.click()}
        >
          + Add files
        </button>
        <p className="mono mt-1 text-[0.65rem] text-[color:var(--color-faint)]">
          Up to 5 MB per file. No customer data or personal information.
        </p>
      </div>

      {error ? (
        <p className="mono rounded border border-[color:var(--color-danger)] bg-[color:var(--color-danger)]/10 px-3 py-2 text-sm text-[color:var(--color-danger)]">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save & resubmit" : "Submit for feedback"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={isPending}
          onClick={() => submit("draft")}
        >
          Save as draft
        </button>
      </div>
    </form>
  );
}
