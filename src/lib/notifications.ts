import type { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import type { VaultEmailProps } from "@/emails/VaultEmail";

const APP_URL = process.env.AUTH_URL || "http://localhost:3000";

type NotifyArgs = {
  userIds: string[];
  type: NotificationType;
  postId?: string | null;
  message: string;
  email?: { subject: string; content: VaultEmailProps } | null;
};

/**
 * Create in-app notifications for the given users and, when an email payload is
 * provided, also send them mail. Never throws into the caller's flow: a failed
 * notification should not fail the underlying action.
 */
export async function notify({
  userIds,
  type,
  postId = null,
  message,
  email = null,
}: NotifyArgs): Promise<void> {
  const ids = Array.from(new Set(userIds)).filter(Boolean);
  if (ids.length === 0) return;

  try {
    await prisma.notification.createMany({
      data: ids.map((userId) => ({ userId, type, postId, message })),
    });

    if (email) {
      const recipients = await prisma.user.findMany({
        where: { id: { in: ids } },
        select: { email: true },
      });
      await sendEmail({
        to: recipients.map((r) => r.email),
        subject: email.subject,
        content: email.content,
      });
    }
  } catch (err) {
    console.error(JSON.stringify({ event: "notify_failed", type, error: (err as Error).name }));
  }
}

export function postUrl(postId: string): string {
  return `${APP_URL}/posts/${postId}`;
}
