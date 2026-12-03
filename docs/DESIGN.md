# The Vault: design system

Base: the Vercel design system (design-md library), adapted for an app with light and dark themes. Approved 2026-12-02.


Base: the Vercel system. Ink-on-white, Geist, hairline borders, stacked soft shadows, sentence-case headlines at weight 600, mono for technical labels only. The Vault's own layer is the catalog ID and three type colors drawn from Vercel's existing accents (no new hues). Every pair below was measured and passes WCAG AA (4.5:1 or better).

## Light (from the Vercel reference)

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

## Dark (Geist dark grays)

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

## Status badges (pill, `caption` 12px, soft fill + deep text)

| Status | Label | Light (text on fill) | Dark (text on fill) |
| --- | --- | --- | --- |
| `SUBMITTED` | Open for feedback | `#0761d1` on `#d3e5ff` | `#52a8ff` on `#0d1f33` |
| `APPROVED` | Approved · Grace H. | `#0b7a3e` on `#dcf5e6` | `#4ade80` on `#0b2617` |
| `CHANGES_REQUESTED` | Changes requested | `#c50000` on `#f7d4d6` | `#ff6166` on `#2e1112` |
| `DRAFT` | Draft | `#4d4d4d` on `#f5f5f5` | `#a1a1a1` on `#1a1a1a` |
| (review queue count) | Needs review | `#ab570a` on `#ffefcf` | `#f5b047` on `#2b1d08` |

## Entry types (catalog ID text + 2px left rule on the card)

| Type | Prefix | Light | Dark |
| --- | --- | --- | --- |
| Skill | `SKL` | `#7928ca` violet (7.1:1) | `#bf7af0` (6.5:1) |
| Prompt | `PRM` | `#0070f3` blue | `#52a8ff` |
| Project | `PRJ` | `#0f7a63` teal (5.3:1) | `#45dec5` (11.3:1) |

## Type, shape, depth

- **Geist** (400/500/600, never 700) and **Geist Mono** via `next/font`. Scale: display-lg 32/40 −1.28px, display-md 24/32 −0.96px, display-sm 20/28 −0.6px, body 16/24, body-sm 14/20 −0.28px, caption 12/16, code 13/20.
- Mono only for catalog IDs, eyebrows, code, file names and table headers. No all-caps outside mono labels.
- Radius: 6px buttons and inputs, 8px cards, 12px dialogs, full for badges. App UI uses 6px buttons only (no 100px marketing pills).
- Depth: inset hairline `0 0 0 1px` border token on cards; dialogs and dropdowns get the Level 5 stack. No heavy drop shadows. No mesh gradient (it is a marketing-hero device; this is an app).
- Icons: inline SVG or `lucide-react` (one dependency) replace the prototype's emoji (bell, comment, star).
- Signature: the catalog ID. Cards read like a well-kept index: `SKL·014` in mono, type color, title, summary, tags, footer with author, rating and comment count.

---

