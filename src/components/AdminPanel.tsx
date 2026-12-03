"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@prisma/client";
import {
  addAllowlistEmails,
  removeAllowlistEmail,
  setLeader,
} from "@/app/actions/admin";

export type AllowlistRow = {
  email: string;
  designatedRole: Role;
  invitedByEmail: string | null;
  hasSignedIn: boolean;
};

export function AdminPanel({
  entries,
  leaderCount,
  adminEmail,
}: {
  entries: AllowlistRow[];
  leaderCount: number;
  adminEmail: string;
}) {
  const router = useRouter();
  const [emails, setEmails] = useState("");
  const [asLeader, setAsLeader] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function refresh() {
    router.refresh();
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setError(null);
    const fd = new FormData();
    fd.set("emails", emails);
    if (asLeader) fd.set("asLeader", "on");
    startTransition(async () => {
      const res = await addAllowlistEmails(fd);
      if (!res.ok) {
        setError(res.error ?? "Could not add emails.");
        return;
      }
      setMsg(`Added ${res.added} email${res.added === 1 ? "" : "s"} to the allowlist.`);
      setEmails("");
      setAsLeader(false);
      refresh();
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="panel p-5">
        <h2 className="display mb-1 text-lg">Invite by email</h2>
        <p className="mb-4 text-sm text-[color:var(--color-muted)]">
          Only these addresses can sign in. Paste one or many — separated by
          commas, spaces, or new lines.
        </p>
        <form onSubmit={handleAdd} className="flex flex-col gap-3">
          <textarea
            className="field resize-y"
            rows={3}
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
            placeholder="ada@example.com, grace@example.com"
          />
          <label className="mono flex items-center gap-2 text-xs text-[color:var(--color-muted)]">
            <input
              type="checkbox"
              checked={asLeader}
              onChange={(e) => setAsLeader(e.target.checked)}
            />
            Designate as team leader (can approve posts)
          </label>
          {msg ? (
            <span className="mono text-xs text-[color:var(--color-verdigris)]">
              {msg}
            </span>
          ) : null}
          {error ? (
            <span className="mono text-xs text-[color:var(--color-danger)]">
              {error}
            </span>
          ) : null}
          <div>
            <button type="submit" className="btn btn-primary" disabled={isPending}>
              {isPending ? "Adding…" : "Add to allowlist"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="display text-lg">Allowlist ({entries.length})</h2>
          <span className="mono text-xs text-[color:var(--color-muted)]">
            {leaderCount} leader{leaderCount === 1 ? "" : "s"} designated
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="eyebrow text-left">
                <th className="pb-2 pr-4 font-normal">Email</th>
                <th className="pb-2 pr-4 font-normal">Role</th>
                <th className="pb-2 pr-4 font-normal">Status</th>
                <th className="pb-2 font-normal">Actions</th>
              </tr>
            </thead>
            <tbody className="mono text-xs">
              {entries.map((row) => {
                const isAdminRow = row.email === adminEmail;
                const isLeaderRow = row.designatedRole === "LEADER";
                return (
                  <tr
                    key={row.email}
                    className="border-t border-[color:var(--color-line-soft)]"
                  >
                    <td className="py-2 pr-4 text-[color:var(--color-parchment)]">
                      {row.email}
                    </td>
                    <td className="py-2 pr-4">
                      <span
                        style={{
                          color: isAdminRow
                            ? "var(--color-brass)"
                            : isLeaderRow
                              ? "var(--color-verdigris)"
                              : "var(--color-muted)",
                        }}
                      >
                        {isAdminRow ? "ADMIN" : row.designatedRole}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-[color:var(--color-faint)]">
                      {row.hasSignedIn ? "active" : "invited"}
                    </td>
                    <td className="py-2">
                      <div className="flex gap-3">
                        {!isAdminRow ? (
                          <>
                            <button
                              type="button"
                              className="uppercase tracking-wider text-[color:var(--color-muted)] hover:text-[color:var(--color-verdigris)]"
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  await setLeader(row.email, !isLeaderRow);
                                  refresh();
                                })
                              }
                            >
                              {isLeaderRow ? "Unset leader" : "Make leader"}
                            </button>
                            <button
                              type="button"
                              className="uppercase tracking-wider text-[color:var(--color-faint)] hover:text-[color:var(--color-danger)]"
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  await removeAllowlistEmail(row.email);
                                  refresh();
                                })
                              }
                            >
                              Remove
                            </button>
                          </>
                        ) : (
                          <span className="text-[color:var(--color-faint)]">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
