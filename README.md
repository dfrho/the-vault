# The Vault

The team's archive of Claude Code skills, prompts and projects. Members sign in with Google (allowlist only), add entries, rate them and comment. One of two leaders approves each entry; until then it's open for feedback.

Built with Next.js 16 (App Router), React 19, Tailwind CSS v4, Prisma 6 on Postgres (Neon), Auth.js v5 with Google, Vercel Blob for files and Resend for email. Hosted on Vercel.

- Design system: [docs/DESIGN.md](docs/DESIGN.md)
- Voice and microcopy: [docs/VOICE.md](docs/VOICE.md)
- Build plan: [docs/BUILD-PLAN.md](docs/BUILD-PLAN.md)
- Original static prototype: [docs/prototype/preview.html](docs/prototype/preview.html)

> Before any deploy that holds real team data, finish the GRC review. Until then, previews run on seeded test data and email stays on `EMAIL_PROVIDER=log`.

## Getting Started

Requires Node 20+ and Docker (for local Postgres).

```bash
npm install
cp .env.example .env.local     # fill in AUTH_SECRET, Google OAuth and ADMIN_EMAIL
docker-compose up -d db
npx prisma migrate dev
npm run db:seed                # optional sample data
npm run dev                    # http://localhost:3000
```

The first sign-in with `ADMIN_EMAIL` is granted ADMIN. Use the Access page to add teammates and appoint leaders.

File uploads need a Vercel Blob store even locally: create one in the Vercel dashboard, then `vercel env pull .env.local` or copy `BLOB_READ_WRITE_TOKEN` in by hand.

### Google OAuth

In Google Cloud Console, create an OAuth client and add `{AUTH_URL}/api/auth/callback/google` as a redirect URI for each environment (local, preview, production).

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build (runs `prisma generate`) |
| `npm run vercel-build` | Vercel build: generate, apply migrations, build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (`test/`) |
| `npm run test:e2e` | Playwright end-to-end tests (`e2e/`), see below |
| `npm run db:seed:e2e` | Reset a local database to the e2e fixture |
| `npm run db:migrate` / `db:seed` / `db:studio` | Prisma helpers |

## End-to-end tests

They run against a local dev server using the dev sign-in and a fixture database, with your installed Google Chrome.

```bash
# .env.local needs AUTH_DEV_LOGIN="true" and a local DATABASE_URL
npm run db:seed:e2e            # wipes and reseeds; refuses non-local databases
npm run dev
npm run test:e2e
```

## Deploying on Vercel

1. Import the repo into Vercel.
2. From the Vercel Marketplace, add **Neon** (sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`) and a **private Blob store** (sets `BLOB_READ_WRITE_TOKEN`).
3. Set `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAIL`, `EMAIL_PROVIDER=log` and `EMAIL_FROM` for Preview and Production separately, and `CRON_SECRET` (32+ random characters) for Production.
4. Turn on deployment protection for previews.
5. Set the build command to `npm run vercel-build` so migrations run on deploy.

## How files work

The browser uploads each file straight to a private Vercel Blob store with a short-lived token from `/api/blob/upload` (signed-in members only, into `uploads/<userId>/`, 5 MB max). On save, the server checks every pathname belongs to the uploader and reads size and type from Blob. Downloads go through `/api/attachments/[id]`, which checks the session and streams the file as an attachment.

## Cleanup, limits and alerts

- **Upload limit:** each member gets up to 30 upload tokens an hour (`UPLOAD_TOKENS_PER_HOUR`).
- **Daily cron** (`vercel.json`, 04:00 UTC): `/api/cron/cleanup` deletes uploaded files never saved to an entry after 24 hours, and prunes security events older than 90 days. It needs `CRON_SECRET`; without it the route refuses every call.
- **Security events** are logged as JSON with `"security": true` and kept in the `SecurityEvent` table. When one crosses a threshold in `SECURITY_ALERT_RULES` (for example 10 denied sign-ins in 15 minutes), admins get a notification and an email.

## CI

GitHub Actions runs typecheck, lint, unit tests and `npm audit` on every push and pull request, and a second job runs the Playwright end-to-end tests against a throwaway Postgres and the dev server. On failure it uploads traces and the server log as the `e2e-results` artifact. Dependabot opens weekly update PRs for npm and Actions.

## Notes

- Keep personal data and customer data out of entries, comments and files.
- `npm audit` still flags `effect` and `deepmerge-ts` inside the Prisma 6 CLI (build-time tooling). Fixing them needs Prisma 7, a separate migration.
- `@vercel/cli-config` is pinned to a patched `zod` through `overrides` in `package.json`.
