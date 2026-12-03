// Shared limits. Safe to import from client and server code.

/** At most this many people can hold the LEADER role (admins can also review). */
export const LEADER_CAP = 2;

/** Per-file upload limit, enforced by the Blob token and checked again on save. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Upload types: text and code, documents, archives and images. */
export const ALLOWED_UPLOAD_TYPES = [
  "text/*",
  "image/*",
  "application/json",
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/gzip",
  "application/x-tar",
  "application/x-yaml",
  "application/yaml",
  "application/toml",
  "application/javascript",
  "application/typescript",
  "application/x-sh",
  "application/octet-stream",
];

/** Most files one entry can carry. */
export const MAX_FILES_PER_ENTRY = 10;

/** Blob pathname prefix for a user's uploads: uploads/<userId>/<filename>. */
export function uploadPrefix(userId: string): string {
  return `uploads/${userId}/`;
}

/** Upload tokens one member can get per hour (MAX_FILES_PER_ENTRY is 10). */
export const UPLOAD_TOKENS_PER_HOUR = 30;

/** Uploaded blobs not saved to an entry within this window are deleted by the cron. */
export const ORPHAN_BLOB_GRACE_MS = 24 * 60 * 60 * 1000;

/** Security events older than this are pruned by the cron. */
export const SECURITY_EVENT_RETENTION_DAYS = 90;

/** Alert admins when an event kind reaches `count` within `windowMinutes`. One alert per kind per hour. */
export const SECURITY_ALERT_RULES: Record<string, { count: number; windowMinutes: number; label: string }> = {
  sign_in_denied: { count: 10, windowMinutes: 15, label: "denied sign-ins" },
  upload_token_refused: { count: 10, windowMinutes: 15, label: "refused upload requests" },
  upload_rate_limited: { count: 3, windowMinutes: 15, label: "upload rate-limit hits" },
};
