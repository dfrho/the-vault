import type { PostStatus } from "@prisma/client";
import { statusMeta } from "@/lib/posts";

export function StatusStamp({
  status,
  by,
}: {
  status: PostStatus;
  by?: string | null;
}) {
  const meta = statusMeta[status];
  return (
    <span className={`stamp ${meta.stampClass}`} title={meta.label}>
      {meta.label}
      {status === "APPROVED" && by ? (
        <span className="opacity-70">· {by}</span>
      ) : null}
    </span>
  );
}
