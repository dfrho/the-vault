import Link from "next/link";
import { Plus, Search as SearchIcon } from "lucide-react";
import type { Prisma, PostStatus, PostType } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/authz";
import { averageStars } from "@/lib/posts";
import { PostCard, type PostCardData } from "@/components/PostCard";

const TYPE_TABS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "SKILL", label: "Skills" },
  { key: "PROMPT", label: "Prompts" },
  { key: "PROJECT", label: "Projects" },
];

const STATUS_TABS: { key: string; label: string }[] = [
  { key: "all", label: "Any status" },
  { key: "SUBMITTED", label: "Open for feedback" },
  { key: "APPROVED", label: "Approved" },
  { key: "CHANGES_REQUESTED", label: "Changes requested" },
];

type Search = {
  type?: string;
  status?: string;
  sort?: string;
  q?: string;
};

function buildHref(base: Search, patch: Partial<Search>): string {
  const params = new URLSearchParams();
  const merged = { ...base, ...patch };
  for (const [k, v] of Object.entries(merged)) {
    if (v && v !== "all") params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

export default async function VaultPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  // Every page checks access itself; a layout doesn't gate its children.
  if (!(await getCurrentUser())) redirect("/login");

  const raw = await searchParams;
  // Unknown filter values fall back to "all" instead of reaching the query.
  const pick = (v: string | undefined, tabs: { key: string }[]) =>
    tabs.some((t) => t.key === v) ? (v as string) : "all";
  const typeFilter = pick(raw.type, TYPE_TABS);
  const statusFilter = pick(raw.status, STATUS_TABS);
  const sort = raw.sort === "top" ? "top" : "newest";
  const q = (raw.q ?? "").trim().slice(0, 100);
  const sp: Search = { type: typeFilter, status: statusFilter, sort, q };

  const where: Prisma.PostWhereInput = { status: { not: "DRAFT" } };
  if (typeFilter !== "all") where.type = typeFilter as PostType;
  if (statusFilter !== "all") where.status = statusFilter as PostStatus;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { summary: { contains: q, mode: "insensitive" } },
      { tags: { has: q.toLowerCase() } },
    ];
  }

  const posts = await prisma.post.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { name: true } },
      approvedBy: { select: { name: true } },
      ratings: { select: { stars: true } },
      _count: { select: { comments: true } },
    },
  });

  let cards: PostCardData[] = posts.map((p) => ({
    id: p.id,
    serial: p.serial,
    type: p.type,
    title: p.title,
    summary: p.summary,
    tags: p.tags,
    status: p.status,
    authorName: p.author.name,
    approvedByName: p.approvedBy?.name ?? null,
    avgStars: averageStars(p.ratings),
    ratingCount: p.ratings.length,
    commentCount: p._count.comments,
  }));

  if (sort === "top") {
    cards = cards.sort(
      (a, b) => b.avgStars - a.avgStars || b.ratingCount - a.ratingCount,
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex max-w-2xl flex-col gap-2">
          <h1 className="display-lg">The team&apos;s skills, prompts and projects.</h1>
          <p className="text-fg-2">
            Find what teammates built, rate it, ask questions, add your own. New entries stay open for
            feedback until a leader approves them.
          </p>
        </div>
        <Link href="/posts/new" className="btn btn-primary self-start sm:self-auto">
          <Plus aria-hidden size={16} />
          Add an entry
        </Link>
      </header>

      <div className="flex flex-col gap-3">
        <form action="/" method="get" role="search" className="flex gap-2">
          {typeFilter !== "all" ? <input type="hidden" name="type" value={typeFilter} /> : null}
          {statusFilter !== "all" ? <input type="hidden" name="status" value={statusFilter} /> : null}
          {sort !== "newest" ? <input type="hidden" name="sort" value={sort} /> : null}
          <label htmlFor="vault-search" className="sr-only">
            Search entries
          </label>
          <div className="relative w-full max-w-md">
            <SearchIcon aria-hidden size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
            <input
              id="vault-search"
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search titles, summaries and tags"
              className="field pl-9"
            />
          </div>
          <button type="submit" className="btn btn-ghost">
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Type" tabs={TYPE_TABS} active={typeFilter} paramKey="type" base={sp} />
          <Segmented label="Status" tabs={STATUS_TABS} active={statusFilter} paramKey="status" base={sp} />
          <Segmented label="Sort" tabs={SORT_TABS} active={sort} paramKey="sort" base={sp} />
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-dialog)] bg-surface-2 px-6 py-12 text-center">
          {q || typeFilter !== "all" || statusFilter !== "all" ? (
            <>
              <p className="display-sm">No entries match.</p>
              <p className="max-w-sm text-sm text-fg-2">
                {q ? `Nothing matches "${q}". ` : ""}Try a different word or clear the filters.
              </p>
              <Link href="/" className="btn btn-ghost">
                Clear filters
              </Link>
            </>
          ) : (
            <>
              <p className="display-sm">Nothing here yet.</p>
              <p className="max-w-sm text-sm text-fg-2">Add the first skill, prompt or project.</p>
              <Link href="/posts/new" className="btn btn-primary">
                Add an entry
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <PostCard key={c.id} post={c} />
          ))}
        </div>
      )}
    </div>
  );
}

const SORT_TABS: { key: string; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "top", label: "Top rated" },
];

function Segmented({
  label,
  tabs,
  active,
  paramKey,
  base,
}: {
  label: string;
  tabs: { key: string; label: string }[];
  active: string;
  paramKey: keyof Search;
  base: Search;
}) {
  return (
    <nav
      aria-label={label}
      className="flex max-w-full overflow-x-auto rounded-[var(--radius-control)] bg-surface-2 p-0.5"
    >
      {tabs.map((t) => {
        const on = active === t.key;
        return (
          <Link
            key={t.key}
            href={buildHref(base, { [paramKey]: t.key } as Partial<Search>)}
            aria-current={on ? "true" : undefined}
            className={`inline-flex min-h-8 shrink-0 items-center rounded-[5px] px-3 text-sm transition-colors ${
              on ? "bg-surface text-fg shadow-[var(--shadow-card)]" : "text-fg-2 hover:text-fg"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
