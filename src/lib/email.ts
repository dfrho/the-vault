import { render } from "@react-email/components";
import { VaultEmail, type VaultEmailProps } from "@/emails/VaultEmail";

// Email is isolated behind this module. EMAIL_PROVIDER=log (default) prints to
// the server console; "resend" sends through the Resend HTTP API. Keep "log"
// on every deploy until the GRC review signs off.

type SendArgs = {
  to: string | string[];
  subject: string;
  content: VaultEmailProps;
};

const FROM = process.env.EMAIL_FROM || "The Vault <vault@example.com>";
const PROVIDER = (process.env.EMAIL_PROVIDER || "log").toLowerCase();

/** Strips CR/LF so a title can't add headers to the subject line. */
function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").slice(0, 200);
}

export async function sendEmail({ to, subject, content }: SendArgs): Promise<void> {
  const recipients = Array.isArray(to) ? to : [to];
  if (recipients.length === 0) return;

  const element = VaultEmail(content);
  const html = await render(element);
  const text = await render(element, { plainText: true });
  const safeSubject = oneLine(subject);

  if (PROVIDER === "resend") {
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      console.error(JSON.stringify({ event: "email_not_sent", reason: "missing_resend_key" }));
      return;
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: recipients, subject: safeSubject, html, text }),
    });
    if (!res.ok) {
      console.error(JSON.stringify({ event: "email_send_failed", status: res.status }));
    }
    return;
  }

  // Full bodies only on a local machine; deployed logs get the event alone.
  if (process.env.VERCEL_ENV) {
    console.info(JSON.stringify({ event: "email_logged", recipients: recipients.length }));
    return;
  }
  console.log(`\n[email:log] to=${recipients.length} recipient(s)\n  subject: ${safeSubject}\n${text}\n`);
}
