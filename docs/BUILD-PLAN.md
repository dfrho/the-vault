# The Vault: build plan, brand palette and voice

## Context

A static HTML preview (now `docs/prototype/preview.html`) shows of **The Vault**, a members-only archive where a team posts, rates, comments on and approves reusable Claude Code skills, prompts and projects. A working implementation of that preview already existed (Next.js 16, React 19, Tailwind v4, Prisma 6 on Postgres, Auth.js v5 Google SSO with an allowlist, leader review, in-app and email notifications). It targets Cloud Run + Cloud SQL and uses a dark "specimen archive" look.

Decisions (2026-12-02):

- **Build on the existing implementation**, not a fresh rewrite.
- **Hosting:** Vercel + Neon Postgres. **Files:** Vercel Blob (private), because Vercel caps function request bodies at 4.5 MB and the earlier code pushed files through a Server Action into Postgres.
- **Design:** the Vercel design system (from the design-md library) as the base. **Light + dark, system default**, three-state toggle. Keep **mono catalog IDs** (`SKL·014`) and a per-type color; status becomes a **flat pill badge** (no rotated stamps).
- **v1 scope:** core archive, leader review, admin, notifications (all four).
- **Leaders:** hard cap of 2. **Email:** Resend with React Email templates, `EMAIL_PROVIDER=log` on every deploy until GRC signs off.

---

## Brand palette (proposed)

Base: the Vercel system. Ink-on-white, Geist, hairline borders, stacked soft shadows, sentence-case headlines at weight 600, mono for technical labels only. The Vault's own layer is the catalog ID and three type colors drawn from Vercel's existing accents (no new hues). Every pair below was measured and passes WCAG AA (4.5:1 or better).

### Light (from the Vercel reference)

| Token | Hex | Role |
| --- | --- | --- |
| `bg` | `#fafafa` | page (canvas-soft) |
| `surface` | `#ffffff` | cards, nav, dialogs, inputs |
| `surface-2` | `#f5f5f5` | inset areas, code blocks, hover |
| `text` | `#171717` | body and headings (17.2:1) |
| `text-2` | `#4d4d4d` | secondary text (8.1:1) |
| `text-3` | `#666666` | captions, placeholders, timestamps (5.5:1; replaces the reference's `#888`, which fails AA) |
| `border` | `#ebebeb` | 1px hairlines |
| `primary` | `#171717` / text `#ffffff` | primary button |
| `link` | `#0070f3` | links, focus ring (4.55:1) |

### Dark (Geist dark grays)

| Token | Hex | Role |
| --- | --- | --- |
| `bg` | `#0a0a0a` | page |
| `surface` | `#111111` | cards, nav |
| `surface-2` | `#1a1a1a` | inset, hover |
| `text` | `#ededed` | body and headings (16.9:1) |
| `text-2` | `#a1a1a1` | secondary (7.3:1 on surface) |
| `text-3` | `#8f8f8f` | captions (6.1:1) |
| `border` | `#2e2e2e` | hairlines |
| `primary` | `#ededed` / text `#0a0a0a` | primary button (inverted) |
| `link` | `#52a8ff` | links, focus ring (7.9:1) |

### Status badges (pill, `caption` 12px, soft fill + deep text)

| Status | Label | Light (text on fill) | Dark (text on fill) |
| --- | --- | --- | --- |
| `SUBMITTED` | Open for feedback | `#0761d1` on `#d3e5ff` | `#52a8ff` on `#0d1f33` |
| `APPROVED` | Approved · Grace H. | `#0b7a3e` on `#dcf5e6` | `#4ade80` on `#0b2617` |
| `CHANGES_REQUESTED` | Changes requested | `#c50000` on `#f7d4d6` | `#ff6166` on `#2e1112` |
| `DRAFT` | Draft | `#4d4d4d` on `#f5f5f5` | `#a1a1a1` on `#1a1a1a` |
| (review queue count) | Needs review | `#ab570a` on `#ffefcf` | `#f5b047` on `#2b1d08` |

### Entry types (catalog ID text + 2px left rule on the card)

| Type | Prefix | Light | Dark |
| --- | --- | --- | --- |
| Skill | `SKL` | `#7928ca` violet (7.1:1) | `#bf7af0` (6.5:1) |
| Prompt | `PRM` | `#0070f3` blue | `#52a8ff` |
| Project | `PRJ` | `#0f7a63` teal (5.3:1) | `#45dec5` (11.3:1) |

### Type, shape, depth

- **Geist** (400/500/600, never 700) and **Geist Mono** via `next/font`. Scale: display-lg 32/40 −1.28px, display-md 24/32 −0.96px, display-sm 20/28 −0.6px, body 16/24, body-sm 14/20 −0.28px, caption 12/16, code 13/20.
- Mono only for catalog IDs, eyebrows, code, file names and table headers. No all-caps outside mono labels.
- Radius: 6px buttons and inputs, 8px cards, 12px dialogs, full for badges. App UI uses 6px buttons only (no 100px marketing pills).
- Depth: inset hairline `0 0 0 1px` border token on cards; dialogs and dropdowns get the Level 5 stack. No heavy drop shadows. No mesh gradient (it is a marketing-hero device; this is an app).
- Icons: inline SVG or `lucide-react` (one dependency) replace the prototype's emoji (bell, comment, star).
- Signature: the catalog ID. Cards read like a well-kept index: `SKL·014` in mono, type color, title, summary, tags, footer with author, rating and comment count.

---

## Voice (proposed)

**Plain, brief, collegial. Engineers talking to engineers.** Sentence case, short headlines that end in a period, verbs on every button, no emoji, no exclamation marks, no "Oops". Say who does what next.

**Terms (use the same word everywhere):** *entry* (not post or item); *Skill / Prompt / Project*; *leader* (approves), *admin* (manages access), *member*; *allowlist*; *feedback* (ratings plus comments); *review* (a leader's decision).

**Status rename:** "Give your feedback" is a call to action, not a state, so the badge reads **Open for feedback** and the card CTA reads **Give feedback**.

| Spot | Copy |
| --- | --- |
| Vault H1 | The team's skills, prompts and projects. |
| Vault lead | Find what teammates built, rate it, ask questions, add your own. New entries stay open for feedback until a leader approves them. |
| Primary CTA | Add an entry |
| Search placeholder | Search titles, summaries and tags |
| Empty vault | Nothing here yet. Add the first skill, prompt or project. |
| No results | No entries match "{query}". Try a different word or clear the filters. |
| Contribute H1 | Add an entry. |
| Contribute lead | Share it with the team. It's open for feedback until a leader approves it. |
| Submit / draft | Submit for review / Save draft |
| File hint | Up to 5 MB per file. No customer data or personal information. |
| Upload error | "{file}" is over 5 MB. Shrink it or link to it in the description. |
| Review H1 | Waiting for review. |
| Review lead | Approve it or send it back with a note. You can't review your own entries. |
| Review empty | You're all caught up. New submissions show up here. |
| Request-changes note | Tell the author what to change. Required. |
| Self-review error | You can't review your own entry. The other leader can. |
| Approve toast | Approved. {Author} has been notified. |
| Admin H1 | Access. |
| Allowlist hint | Only these people can sign in. Paste one or more emails, separated by commas, spaces or new lines. |
| Leader cap error | There are already 2 leaders. Remove one before adding another. |
| Remove member confirm | Remove {email}? They lose access right away. Their entries stay. / Remove access / Keep |
| Delete entry confirm | Delete "{title}"? Its files, ratings and comments go too. This can't be undone. / Delete entry / Keep |
| Login | The Vault. The team's archive of Claude Code skills, prompts and projects. Invite only. / Continue with Google |
| Not on allowlist | {email} isn't on the allowlist. Ask an admin to add you. |
| Notification: approved | {Leader} approved "{title}". |
| Notification: changes | {Leader} asked for changes on "{title}". |
| Footer | The Vault · internal archive · keep entries free of personal data |

---

## Build plan

### Phase 0: Import and scaffold (`p0`)

1. Create the repo; import the earlier code **excluding** `node_modules/`, `.next/`, `__MACOSX/`, `tsconfig.tsbuildinfo` and `.env` (never copied, never read).
2. Apply project-scaffold: write its `CLAUDE.md` verbatim; merge `.gitignore` (add `.env*` except `.env.example`, `.vercel`, `.DS_Store`); refresh `README.md`.
3. Move `SKILL.md` to `.claude/skills/frontend-design/SKILL.md`. Copy the preview HTML to `docs/prototype/`. Add `docs/DESIGN.md` (palette, type, components above) and `docs/VOICE.md` (voice, terms, microcopy table).
4. Use `example.com` for every address in examples and seeds.
5. Secret check: grep the tree for keys, tokens and real addresses before staging.
6. `npm install`, `npx prisma generate`, then baseline `typecheck`, `lint`, `test`, `build` to record what already passes.
7. `git init -b main`, commit "p0: import The Vault". Push to the GitHub remote.

### Phase 1: Move to Vercel, Neon and Blob (`p1`)

- Read `node_modules/next/dist/docs/` for Next 16 specifics first. Rename `src/middleware.ts` to `src/proxy.ts` (Auth.js v5 `auth` export as the proxy); confirm the Auth.js beta works there.
- Drop `output: "standalone"`, `Dockerfile` and `docker-entrypoint.sh`. Keep `docker-compose.yml` for local Postgres only.
- Prisma: `directUrl = env("DIRECT_URL")` for Neon migrations, pooled `DATABASE_URL` at runtime. Add a `vercel-build` script: `prisma generate && prisma migrate deploy && next build`.
- New `src/lib/env.ts`: Zod-validated env, imported by server code only.
- Files on **Vercel Blob (private)**: new migration replaces `Attachment.data` with `pathname`, keeps filename, mime type and size. `PostForm` uploads in the browser with `@vercel/blob/client`; a `handleUpload` route checks the session, allowed content types and `MAX_UPLOAD_BYTES` before issuing the token. `/api/attachments/[id]` checks the session, then streams from Blob with `Content-Disposition: attachment` and `nosniff`. Deleting an entry or attachment deletes the blob. Verify private-store APIs in the current `@vercel/blob` docs; if private access isn't available on the plan, use random pathnames and only ever serve through the auth-checked route.

### Phase 2: Security fixes found in the existing code (`p2`)

- **Stale privileges:** `requireUser` trusts the role in the JWT, so a removed member or an unset leader keeps access until the token expires. Look up the user and allowlist entry in the database on every `requireUser` call.
- **HTML injection in email:** `reviews.ts` and `posts.ts` build email HTML from raw titles and review notes. Replace with React Email templates (escaped) in `src/emails/`.
- **Leader cap of 2:** enforce in the admin actions inside a transaction (`LEADER_CAP = 2` in `src/lib/constants.ts`), plus allowlist `designatedRole`.
- Security headers in `proxy.ts` or `next.config.ts`: CSP (self, Google avatars, Blob host), HSTS, nosniff, frame-ancestors none, referrer policy.
- Keep `rehype-sanitize` on markdown. Remove emoji from notification messages.
- Dev sign-in for local testing only: a Credentials provider enabled when `AUTH_DEV_LOGIN=true` **and** `NODE_ENV !== "production"`; `env.ts` fails the build if it is set in production. Lets e2e and visual checks run without Google.
- Run `/owasp-security-audit:security-audit` on `src/` and save the report to `docs/security/`.

### Phase 3: Design system and restyle (`p3`)

- Tokens in `src/app/globals.css` as CSS variables for `:root` and `.dark`, mapped through Tailwind v4 `@theme`. Geist and Geist Mono via `next/font`.
- `next-themes` (`attribute="class"`, `defaultTheme="system"`), three-state `ThemeToggle` in the nav, no flash (`suppressHydrationWarning`).
- Restyle the existing components, keeping their logic: `NavBar`, `PostCard`, `StatusStamp` becomes `StatusBadge`, `StarRating`, `PostForm`, `MarkdownView`, `CommentThread`, `ReviewActions`, `AdminPanel`, `DeletePostButton`, the login page and the notifications page.
- Layout: 1200px max content width, 3/2/1 card grid, sticky 64px nav, 44px touch targets on mobile, visible focus rings in the `link` color.
- ui-taste finish: render every screen at 375, 768 and 1280 in both themes in the browser pane, compare with the preview and `docs/DESIGN.md`, fix in one batch, re-check.

### Phase 4: Copy pass (`p4`)

Apply `docs/VOICE.md` across pages, empty states, errors, confirmations, toasts, notifications and email templates. Rename the status label in the UI only (the `SUBMITTED` enum stays).

### Phase 5: Notifications (`p5`)

Bell with unread count, notifications page, mark-read. Email on submission (to leaders), approval and changes requested (to author) through `src/lib/email.ts` with React Email; `EMAIL_PROVIDER=log` by default.

### Phase 6: Tests (`p6`)

- Unit (keep `node --test`): validation, `requireUser` with removed and demoted users, review rules (self-review blocked, note required for changes, approval clears on edit), leader cap, upload-token checks, email escaping.
- E2E with Playwright (new dev dependency) using the dev sign-in: contribute with a file, rate, comment, leader approves, author sees the notification, admin adds and removes a member, a third leader is blocked. 375/1280, light and dark.

### Phase 7: Vercel deploy (`p7`)

- Link the Vercel project; add Neon and Blob through the Vercel Marketplace (the owner approves each); set env vars per environment (separate Google OAuth client redirect URIs for preview and production).
- Turn on Vercel deployment protection for previews. Previews run on seeded test data only.
- **Production with real team data waits for GRC sign-off.** Then the owner switches `EMAIL_PROVIDER=resend`.

---

## Critical files

- From the earlier code: `src/auth.ts`, `src/auth.config.ts`, `src/middleware.ts` (to `proxy.ts`), `src/lib/authz.ts`, `src/lib/email.ts`, `src/lib/notifications.ts`, `src/app/actions/{posts,reviews,admin}.ts`, `src/app/api/attachments/[id]/route.ts`, `prisma/schema.prisma`, `src/app/globals.css`, `src/components/*`, `next.config.ts`, `package.json`.
- New: `src/lib/env.ts`, `src/lib/constants.ts`, `src/app/api/blob/upload/route.ts`, `src/emails/*`, `src/components/ThemeToggle.tsx`, `src/components/StatusBadge.tsx`, `docs/DESIGN.md`, `docs/VOICE.md`, `CLAUDE.md`.
- New dependencies (each with a reason in the README): `@vercel/blob`, `next-themes`, `geist`, `@react-email/components`, `lucide-react`, `@playwright/test` (dev).

## Verification

1. After each phase: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
2. Local: `docker-compose up -d db`, `prisma migrate dev`, seed, `npm run dev` with dev sign-in; walk every screen in the browser pane at 375/768/1280, light and dark, checking contrast, focus order and no horizontal scroll.
3. `npx playwright test` for the full contribute, review and admin flow.
4. Upload a 4.9 MB and a 6 MB file on a Vercel preview: the first stores in Blob and downloads only when signed in; the second gets the size error.
5. Security: remove a signed-in member in admin, then confirm their next request is refused; OWASP audit report saved with no open High or Critical.
6. Push to GitHub.
