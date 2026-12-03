# The Vault — Team AI Engineering Archive

A members-only "vault" where the team posts and reviews reusable **Claude Code
Skills, Prompts, and Projects**. Anyone on the allowlist can contribute; the
team gives feedback (1–5★ ratings + threaded comments); two designated leaders
approve. Entries are labeled **"Give your feedback"** until approved.

Built with **Next.js 16 (App Router) + React + Tailwind CSS v4**, **Postgres via
Prisma**, and **Auth.js (NextAuth v5) Google SSO**.

## Features

- **Google SSO** gated by an admin-managed **allowlist** — only pre-approved
  emails can sign in.
- **Contribute** Skills / Prompts / Projects with a markdown editor (live
  preview) and file uploads (stored in Postgres).
- **Feedback**: star ratings (average + count) and threaded comments.
- **Review workflow**: either of two leaders can **Approve** or **Request
  changes** (with a note). Leaders can't approve their own posts. Editing an
  approved post sends it back to review.
- **Admin** page: manage the allowlist (single or bulk paste) and appoint the
  two team leaders.
- **Notifications**: in-app bell + email (on submission, approval, changes
  requested) via a swappable provider (`log` in dev, Resend in prod).

## Design

The UI follows `SKILL.md` (frontend-design): a **"specimen archive"** identity —
deep petrol vault background, brass fittings, and **verdigris** (aged-brass
patina) for the *Approved* seal. Signature element: angled monospace **status
stamps**. Type: Space Grotesk (display), Source Serif 4 (prose), JetBrains Mono
(labels/catalog IDs like `SKL·014`).

## Local development

Requires Node 20+ and Docker (for Postgres).

```bash
# 1. Install
npm install

# 2. Configure env
cp .env.example .env   # then fill in AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET and ADMIN_EMAIL
npx auth secret        # writes AUTH_SECRET

# 3. Start Postgres
docker-compose up -d db

# 4. Apply schema + generate client
npx prisma migrate deploy   # or: npm run db:migrate (dev)
npx prisma generate

# 5. Run
npm run dev                 # http://localhost:3000
```

The **first sign-in with `ADMIN_EMAIL`** is auto-granted ADMIN — then use the
Admin page to add teammates and appoint leaders. No manual seeding required
(`npm run db:seed` is available as a convenience).

### Google OAuth setup

In Google Cloud Console → APIs & Services → Credentials, create an OAuth client
and add the redirect URI: `{AUTH_URL}/api/auth/callback/google`
(e.g. `http://localhost:3000/api/auth/callback/google`). Put the client ID/secret
in `.env`.

## Full stack via Docker

```bash
docker-compose up --build   # app on :3000, Postgres on :5432; migrations auto-run
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Prod build (runs `prisma generate`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (validation/formatting helpers) |
| `npm run db:migrate` / `db:seed` / `db:studio` | Prisma helpers |

## Deployment (Google Cloud)

Designed to run as a container on **Cloud Run** with **Cloud SQL for
PostgreSQL** (`Dockerfile` emits a standalone server; the entrypoint runs
`prisma migrate deploy` on boot). Provide the env vars from `.env.example` as
Cloud Run secrets/vars and point `DATABASE_URL` at Cloud SQL.

> ⚠️ **Before deploying to any external/hosted environment, start a GRC review.**
> If you already have approval, coordinate in `#it-helpdesk`.

## Notes & constraints

- **Files are stored in Postgres** (`Attachment.data` BYTEA) with a size cap
  (`MAX_UPLOAD_BYTES`, default 5 MB). The storage layer is isolated in
  `src/app/actions/posts.ts` so it can move to Cloud Storage/S3 if files grow.
- **No PII** should be placed in posts, comments, or uploads.
- Next 16 deprecates the `middleware.ts` filename in favor of `proxy.ts`; the
  current file still works (warns on build) and is kept for NextAuth
  compatibility.

## Project map

```
src/
  auth.ts, auth.config.ts        # NextAuth v5 config + allowlist gate
  middleware.ts                  # route protection (Edge)
  lib/                           # db, authz, email, notifications, validation, posts
  app/
    login/                       # public sign-in (the "vault door")
    (app)/                       # authenticated shell: vault, posts, review, admin, notifications
    actions/                     # server actions: posts, ratings, comments, reviews, admin
    api/attachments/[id]/        # authenticated file download
  components/                    # PostCard, StarRating, PostForm, CommentThread, ReviewActions, AdminPanel, …
prisma/schema.prisma             # data model
prisma/migrations/0_init/        # initial migration
```
