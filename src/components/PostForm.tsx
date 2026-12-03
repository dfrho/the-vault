"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import type { PostType } from "@prisma/client";
import { Paperclip, X } from "lucide-react";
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
        setError(res.error ?? "That didn't save. Try again.");
        return;
      }
      router.push(`/posts/${res.postId}`);
      router.refresh();
    });
  }

  const fileCount = keptExisting.length + files.length;

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit("submit");
      }}
    >
      <fieldset>
        <legend className="label">Type</legend>
        <div role="radiogroup" className="inline-flex rounded-[var(--radius-control)] bg-surface-2 p-0.5">
          {TYPES.map((t) => {
            const on = type === t;
            return (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setType(t)}
                className={`inline-flex min-h-9 items-center gap-2 rounded-[5px] px-4 text-sm transition-colors ${
                  on ? "bg-surface text-fg shadow-[var(--shadow-card)]" : "text-fg-2 hover:text-fg"
                }`}
              >
                <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: typeMeta[t].colorVar }} />
                {typeMeta[t].label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label className="label" htmlFor="title">
          Title
        </label>
        <input
          id="title"
          className="field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Frontend design skill for distinctive UI"
          maxLength={140}
          required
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
          placeholder="What it is and when to reach for it, in a line or two."
          maxLength={400}
          aria-describedby="summary-hint"
        />
        <p id="summary-hint" className="hint">
          Shows on the card in the vault. {summary.length}/400
        </p>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="label mb-0" htmlFor="body">
            Content
          </label>
          <div className="inline-flex rounded-[var(--radius-control)] bg-surface-2 p-0.5 text-xs">
            {(["Write", "Preview"] as const).map((mode) => {
              const on = (mode === "Preview") === preview;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPreview(mode === "Preview")}
                  className={`min-h-7 rounded-[5px] px-3 ${on ? "bg-surface text-fg shadow-[var(--shadow-card)]" : "text-fg-2"}`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>
        {preview ? (
          <div className="min-h-64 rounded-[var(--radius-control)] border border-border bg-surface p-4">
            {body.trim() ? (
              <MarkdownView>{body}</MarkdownView>
            ) : (
              <p className="text-sm text-fg-3">Nothing to preview yet.</p>
            )}
          </div>
        ) : (
          <textarea
            id="body"
            className="field mono min-h-64 resize-y text-[13px] leading-5"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            aria-describedby="body-hint"
            placeholder={"# Overview\n\nWhat it does, how to use it and any gotchas."}
          />
        )}
        <p id="body-hint" className="hint">
          Markdown, including tables and code blocks.
        </p>
      </div>

      <div>
        <label className="label" htmlFor="tags">
          Tags
        </label>
        <input
          id="tags"
          className="field"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="frontend, design, tailwind"
          aria-describedby="tags-hint"
        />
        <p id="tags-hint" className="hint">
          Separate with commas. Up to 12.
        </p>
      </div>

      <div>
        <span className="label">Files</span>
        {fileCount > 0 ? (
          <ul className="mb-2 divide-y divide-border rounded-[var(--radius-control)] border border-border">
            {keptExisting.map((a) => (
              <FileRow
                key={a.id}
                name={a.filename}
                size={a.sizeBytes}
                onRemove={() => setRemoveIds((r) => [...r, a.id])}
              />
            ))}
            {files.map((f, i) => (
              <FileRow
                key={`${f.name}-${i}`}
                name={f.name}
                size={f.size}
                pending
                onRemove={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
              />
            ))}
          </ul>
        ) : null}

        <input
          ref={fileInputRef}
          id="files"
          type="file"
          multiple
          className="sr-only"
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
          className="btn btn-ghost btn-sm"
          disabled={fileCount >= MAX_FILES_PER_ENTRY}
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip aria-hidden size={14} />
          Add files
        </button>
        <p className="hint">
          Up to {MAX_UPLOAD_BYTES / 1_048_576} MB per file, {MAX_FILES_PER_ENTRY} files. No customer data or personal
          information.
        </p>
      </div>

      {error ? (
        <p role="alert" className="alert-error">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2 border-t border-border pt-6">
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          {isPending ? "Saving..." : "Submit for review"}
        </button>
        <button type="button" className="btn btn-ghost" disabled={isPending} onClick={() => submit("draft")}>
          Save draft
        </button>
      </div>
    </form>
  );
}

function FileRow({
  name,
  size,
  pending,
  onRemove,
}: {
  name: string;
  size: number;
  pending?: boolean;
  onRemove: () => void;
}) {
  return (
    <li className="flex min-h-11 items-center justify-between gap-3 px-3 text-sm">
      <span className="mono min-w-0 truncate">
        {name}{" "}
        <span className="text-fg-3">
          {Math.max(1, Math.round(size / 1024))} KB{pending ? " · uploads on save" : ""}
        </span>
      </span>
      <button type="button" className="btn btn-link btn-sm hover:text-changes-fg" aria-label={`Remove ${name}`} onClick={onRemove}>
        <X aria-hidden size={14} />
      </button>
    </li>
  );
}
