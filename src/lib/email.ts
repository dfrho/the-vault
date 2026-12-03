// Email is isolated behind this module so the provider is swappable.
// EMAIL_PROVIDER=log (default) prints to the server console; "resend" sends via
// the Resend HTTP API (no SDK dependency needed).

type SendArgs = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
};

const FROM = process.env.EMAIL_FROM || "The Vault <vault@example.com>";
const PROVIDER = (process.env.EMAIL_PROVIDER || "log").toLowerCase();

export async function sendEmail({ to, subject, html, text }: SendArgs): Promise<void> {
  const recipients = Array.isArray(to) ? to : [to];
  if (recipients.length === 0) return;

  if (PROVIDER === "resend") {
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      console.warn("[email] RESEND_API_KEY missing; falling back to log.");
    } else {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from: FROM, to: recipients, subject, html, text }),
      });
      if (!res.ok) {
        console.error("[email] Resend error:", res.status, await res.text());
      }
      return;
    }
  }

  // Default: log to console (dev / no provider configured).
  console.log(
    `\n[email:log] to=${recipients.join(", ")}\n  from: ${FROM}\n  subject: ${subject}\n  ${text ?? html.replace(/<[^>]+>/g, " ").trim()}\n`,
  );
}
