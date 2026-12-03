"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@prisma/client";
import { addAllowlistEmails, removeAllowlistEmail, setLeader } from "@/app/actions/admin";
import { LEADER_CAP } from "@/lib/constants";

export type AllowlistRow = {
  email: string;
  designatedRole: Role;
  invitedByEmail: string | null;
  hasSignedIn: boolean;
};

const ROLE_LABEL: Record<Role, string> = { ADMIN: "Admin", LEADER: "Leader", MEMBER: "Member" };
const ROLE_BADGE: Record<Role, string> = { ADMIN: "badge-open", LEADER: "badge-approved", MEMBER: "badge-draft" };

export function AdminPanel({
  entries,
  leaderCount,
  currentEmail,
  bootstrapEmail,
}: {
  entries: AllowlistRow[];
  leaderCount: number;
  currentEmail: string;
  bootstrapEmail: string;
}) {
  const router = useRouter();
  const [emails, setEmails] = useState("");
  const [asLeader, setAsLeader] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const capFull = leaderCount >= LEADER_CAP;

  function run(action: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    setNotice(null);
    startTransition(async () => {
      const res = await action();
      if (!res.ok) {
        setNotice({ tone: "error", text: res.error ?? "That didn't save. Try again." });
        return;
      }
      setNotice({ tone: "ok", text: success });
      setConfirmRemove(null);
      router.refresh();
    });
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("emails", emails);
    if (asLeader) fd.set("asLeader", "on");
    run(async () => {
      const res = await addAllowlistEmails(fd);
      if (res.ok) {
        setEmails("");
        setAsLeader(false);
      }
      return res;
    }, "Added to the allowlist.");
  }

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="invite-heading" className="panel flex flex-col gap-4 p-5 sm:p-6">
        <div>
          <h2 id="invite-heading" className="display-sm">
            Add people
          </h2>
          <p className="mt-1 text-sm text-fg-2">
            Only these people can sign in. Paste one or more emails, separated by commas, spaces or new
            lines.
          </p>
        </div>
        <form onSubmit={handleAdd} className="flex flex-col gap-3">
          <label htmlFor="emails" className="sr-only">
            Email addresses
          </label>
          <textarea
            id="emails"
            className="field resize-y"
            rows={3}
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
            placeholder="ada@example.com, grace@example.com"
          />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-[var(--color-fg)]"
              checked={asLeader}
              disabled={capFull}
              onChange={(e) => setAsLeader(e.target.checked)}
            />
            <span className={capFull ? "text-fg-3" : undefined}>
              Make them leaders (they can approve entries)
              {capFull ? ` · ${LEADER_CAP} of ${LEADER_CAP} leaders already` : null}
            </span>
          </label>
          <div>
            <button type="submit" className="btn btn-primary" disabled={isPending || !emails.trim()}>
              {isPending ? "Adding..." : "Add to allowlist"}
            </button>
          </div>
        </form>
      </section>

      {notice ? (
        <p
          role={notice.tone === "error" ? "alert" : "status"}
          className={notice.tone === "error" ? "alert-error" : "rounded-[var(--radius-control)] bg-approved-bg px-3 py-2 text-sm text-approved-fg"}
        >
          {notice.text}
        </p>
      ) : null}

      <section aria-labelledby="list-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="list-heading" className="display-sm">
            Allowlist <span className="mono text-base font-normal text-fg-3">{entries.length}</span>
          </h2>
          <span className="text-sm text-fg-2">
            {leaderCount} of {LEADER_CAP} leaders
          </span>
        </div>

        <div className="panel overflow-hidden">
          <div className="eyebrow hidden grid-cols-[1fr_110px_90px_200px] gap-4 border-b border-border bg-surface-2 px-4 py-2 md:grid">
            <span>Email</span>
            <span>Role</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="divide-y divide-border">
            {entries.map((row) => {
              const locked = row.designatedRole === "ADMIN" || row.email === bootstrapEmail || row.email === currentEmail;
              const isLeaderRow = row.designatedRole === "LEADER";
              const role: Role = row.email === bootstrapEmail ? "ADMIN" : row.designatedRole;
              return (
                <li
                  key={row.email}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-sm md:grid-cols-[1fr_110px_90px_200px]"
                >
                  <span className="mono min-w-0 truncate">{row.email}</span>
                  <span>
                    <span className={`badge ${ROLE_BADGE[role]}`}>{ROLE_LABEL[role]}</span>
                  </span>
                  <span className="text-fg-3">{row.hasSignedIn ? "Active" : "Invited"}</span>
                  <span className="col-span-2 flex flex-wrap justify-start gap-1 md:col-span-1 md:justify-end">
                    {locked ? (
                      <span className="text-fg-3">No actions</span>
                    ) : confirmRemove === row.email ? (
                      <>
                        <span className="w-full text-xs text-changes-fg md:text-right">
                          They lose access right away. Their entries stay.
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm bg-changes-fg text-surface"
                          disabled={isPending}
                          onClick={() => run(() => removeAllowlistEmail(row.email), `Removed ${row.email}.`)}
                        >
                          Remove access
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmRemove(null)}>
                          Keep
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn btn-link btn-sm"
                          disabled={isPending || (!isLeaderRow && capFull)}
                          title={!isLeaderRow && capFull ? `There are already ${LEADER_CAP} leaders.` : undefined}
                          onClick={() =>
                            run(
                              () => setLeader(row.email, !isLeaderRow),
                              isLeaderRow ? `${row.email} is no longer a leader.` : `${row.email} is now a leader.`,
                            )
                          }
                        >
                          {isLeaderRow ? "Remove leader" : "Make leader"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-link btn-sm hover:text-changes-fg"
                          disabled={isPending}
                          aria-label={`Remove ${row.email}`}
                          onClick={() => setConfirmRemove(row.email)}
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
