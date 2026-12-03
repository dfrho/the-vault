import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { adminEmail } from "@/lib/access";
import { notify } from "@/lib/notifications";
import { SECURITY_ALERT_RULES, UPLOAD_TOKENS_PER_HOUR } from "@/lib/constants";

const APP_URL = process.env.AUTH_URL || "http://localhost:3000";

type Detail = Record<string, string | number | boolean | null>;

/**
 * Records a security event: one JSON log line plus a SecurityEvent row, then
 * alerts admins if the event kind crossed its threshold. Ids and event names
 * only, never email addresses or content. Never throws into the caller.
 */
export async function recordSecurityEvent(kind: string, actorId: string | null = null, detail: Detail = {}) {
  console.info(JSON.stringify({ event: kind, security: true, actorId, ...detail, ts: new Date().toISOString() }));
  try {
    await prisma.securityEvent.create({
      data: { kind, actorId, detail: detail as Prisma.InputJsonObject },
    });
    await maybeAlert(kind);
  } catch (e) {
    console.error(JSON.stringify({ event: "security_event_not_saved", kind, error: (e as Error).name }));
  }
}

async function maybeAlert(kind: string) {
  const rule = SECURITY_ALERT_RULES[kind];
  if (!rule) return;
  const since = new Date(Date.now() - rule.windowMinutes * 60_000);
  const count = await prisma.securityEvent.count({ where: { kind, createdAt: { gte: since } } });
  if (count < rule.count) return;

  // One alert per kind per hour.
  const recent = await prisma.securityEvent.findFirst({
    where: {
      kind: "security_alert",
      createdAt: { gte: new Date(Date.now() - 60 * 60_000) },
      detail: { path: ["kind"], equals: kind },
    },
    select: { id: true },
  });
  if (recent) return;

  await prisma.securityEvent.create({ data: { kind: "security_alert", detail: { kind, count } } });
  console.warn(JSON.stringify({ event: "security_alert", security: true, kind, count }));

  const message = `Security alert: ${count} ${rule.label} in the last ${rule.windowMinutes} minutes.`;
  await notify({
    userIds: await adminUserIds(),
    type: "SECURITY_ALERT",
    message,
    email: {
      subject: "Security alert in The Vault",
      content: {
        preview: message,
        heading: "Something needs a look.",
        lines: [message, "Check the Vercel runtime logs for events with \"security\": true."],
        cta: { label: "Open notifications", href: `${APP_URL}/notifications` },
      },
    },
  });
}

/** Admins come from the allowlist plus ADMIN_EMAIL, as for review notifications. */
async function adminUserIds(): Promise<string[]> {
  const emails = (
    await prisma.allowlistEntry.findMany({ where: { designatedRole: "ADMIN" }, select: { email: true } })
  ).map((e) => e.email);
  if (adminEmail()) emails.push(adminEmail());
  const users = await prisma.user.findMany({ where: { email: { in: emails } }, select: { id: true } });
  return users.map((u) => u.id);
}

/** True when the member has used up this hour's upload tokens. */
export async function uploadLimitReached(userId: string): Promise<boolean> {
  const issued = await prisma.securityEvent.count({
    where: {
      kind: "upload_token_issued",
      actorId: userId,
      createdAt: { gte: new Date(Date.now() - 60 * 60_000) },
    },
  });
  return issued >= UPLOAD_TOKENS_PER_HOUR;
}
