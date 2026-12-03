import "server-only";
import { z } from "zod";

// Server environment, validated once at startup. Import from server code only.
const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().min(1),
    AUTH_SECRET: z.string().min(16),
    ADMIN_EMAIL: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
    EMAIL_PROVIDER: z.enum(["log", "resend"]).default("log"),
    EMAIL_FROM: z.string().min(3).default("The Vault <[REDACTED_EMAIL_001]>"),
    RESEND_API_KEY: z.string().optional(),
    BLOB_READ_WRITE_TOKEN: z.string().optional(),
    // Local-only sign-in for testing without Google. Never allowed in production.
    AUTH_DEV_LOGIN: z.enum(["true", "false"]).default("false"),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production" && env.AUTH_DEV_LOGIN === "true") {
      ctx.addIssue({ code: "custom", path: ["AUTH_DEV_LOGIN"], message: "Must be false in production." });
    }
    if (env.EMAIL_PROVIDER === "resend" && !env.RESEND_API_KEY) {
      ctx.addIssue({ code: "custom", path: ["RESEND_API_KEY"], message: "Required when EMAIL_PROVIDER=resend." });
    }
  });

export const env = schema.parse(process.env);
export const devLoginEnabled = env.NODE_ENV !== "production" && env.AUTH_DEV_LOGIN === "true";
