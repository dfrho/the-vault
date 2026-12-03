import type { PostStatus } from "@prisma/client";
import { statusMeta } from "@/lib/posts";

export function StatusBadge({
  status,
  by,
}: {
  status: PostStatus;
  by?: string | null;
}) {
  const meta = statusMeta[status];
  return (
    <span className={`badge ${meta.badgeClass}`}>
      {meta.label}
      {status === "APPROVED" && by ? <span className="opacity-80">· {by}</span> : null}
    </span>
  );
}
