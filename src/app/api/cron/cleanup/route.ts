import { del, list } from "@vercel/blob";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ORPHAN_BLOB_GRACE_MS, SECURITY_EVENT_RETENTION_DAYS } from "@/lib/constants";
import { isCronAuthorized, selectOrphanBlobs } from "@/lib/policy";
import { recordSecurityEvent } from "@/lib/security";

export const maxDuration = 60;

// Daily job (vercel.json "crons"). Vercel sends Authorization: Bearer $CRON_SECRET.
// 1. Deletes uploaded blobs that never made it onto an entry (older than the grace window).
// 2. Prunes old security events.
export async function GET(request: Request): Promise<NextResponse> {
  if (!isCronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const now = Date.now();
    const orphans: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: "uploads/", cursor, limit: 1000 });
      const known = await prisma.attachment.findMany({
        where: { pathname: { in: page.blobs.map((b) => b.pathname) } },
        select: { pathname: true },
      });
      // Only folders of users in this database: a local or preview database
      // sharing the Blob store must never delete another environment's files.
      const owners = await prisma.user.findMany({
        where: { id: { in: page.blobs.map((b) => b.pathname.split("/")[1] ?? "") } },
        select: { id: true },
      });
      orphans.push(
        ...selectOrphanBlobs(
          page.blobs,
          new Set(known.map((k) => k.pathname)),
          new Set(owners.map((o) => o.id)),
          now,
          ORPHAN_BLOB_GRACE_MS,
        ),
      );
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);

    for (let i = 0; i < orphans.length; i += 100) {
      await del(orphans.slice(i, i + 100));
    }

    const pruned = await prisma.securityEvent.deleteMany({
      where: { createdAt: { lt: new Date(now - SECURITY_EVENT_RETENTION_DAYS * 86_400_000) } },
    });

    await recordSecurityEvent("cron_cleanup", null, { orphanBlobsDeleted: orphans.length, eventsPruned: pruned.count });
    return NextResponse.json({ orphanBlobsDeleted: orphans.length, eventsPruned: pruned.count });
  } catch (e) {
    console.error(JSON.stringify({ event: "cron_cleanup_failed", security: true, error: (e as Error).name }));
    return NextResponse.json({ error: "Cleanup failed." }, { status: 500 });
  }
}
