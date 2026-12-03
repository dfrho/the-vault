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
