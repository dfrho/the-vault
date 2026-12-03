import Link from "next/link";
import type { Prisma, PostStatus, PostType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { averageStars } from "@/lib/posts";
import { PostCard, type PostCardData } from "@/components/PostCard";

const TYPE_TABS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "SKILL", label: "Skills" },
  { key: "PROMPT", label: "Prompts" },
  { key: "PROJECT", label: "Projects" },
];

const STATUS_TABS: { key: string; label: string }[] = [
  { key: "all", label: "Everything" },
  { key: "SUBMITTED", label: "Give your feedback" },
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
  const sp = await searchParams;
  const typeFilter = sp.type ?? "all";
  const statusFilter = sp.status ?? "all";
  const sort = sp.sort ?? "newest";
  const q = (sp.q ?? "").trim();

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
      {/* masthead */}
      <header className="flex flex-col gap-3 border-b border-[color:var(--color-line)] pb-6">
        <p className="eyebrow">Specimen archive</p>
        <h1 className="display max-w-2xl text-3xl font-700 leading-tight tracking-tight sm:text-4xl">
          The team&apos;s catalogue of Claude Code skills, prompts &amp; projects.
        </h1>
        <p className="max-w-xl text-[color:var(--color-muted)]">
          Browse what teammates have built, rate and comment on entries, and
          contribute your own. Fresh entries are marked{" "}
          <span className="text-[color:var(--color-brass)]">Give your feedback</span>{" "}
          until a leader approves them.
        </p>
        <div>
          <Link href="/posts/new" className="btn btn-primary">
            + Contribute an entry
          </Link>
        </div>
      </header>

      {/* filters */}
      <div className="flex flex-col gap-4">
        <form action="/" method="get" className="flex flex-wrap items-center gap-2">
          {typeFilter !== "all" ? (
            <input type="hidden" name="type" value={typeFilter} />
          ) : null}
          {statusFilter !== "all" ? (
            <input type="hidden" name="status" value={statusFilter} />
          ) : null}
          {sort !== "newest" ? (
            <input type="hidden" name="sort" value={sort} />
          ) : null}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search titles, summaries, tags…"
            className="field max-w-xs"
          />
          <button type="submit" className="btn btn-ghost">
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <TabRow
            tabs={TYPE_TABS}
            active={typeFilter}
            paramKey="type"
            base={sp}
          />
          <TabRow
            tabs={STATUS_TABS}
            active={statusFilter}
            paramKey="status"
            base={sp}
          />
          <div className="flex items-center gap-2">
            <span className="eyebrow">Sort</span>
            <Link
              href={buildHref(sp, { sort: "newest" })}
              className={tabClass(sort === "newest")}
            >
              Newest
            </Link>
            <Link
              href={buildHref(sp, { sort: "top" })}
              className={tabClass(sort === "top")}
            >
              Top rated
            </Link>
          </div>
        </div>
      </div>

      {/* grid */}
      {cards.length === 0 ? (
        <div className="panel flex flex-col items-center gap-2 p-12 text-center">
          <p className="display text-lg">Nothing here yet</p>
          <p className="text-sm text-[color:var(--color-muted)]">
            {q
              ? "No entries match your search. Try a different term."
              : "Be the first to contribute an entry to the vault."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <PostCard key={c.id} post={c} />
          ))}
        </div>
      )}
    </div>
  );
}

function tabClass(active: boolean): string {
  return `mono text-xs uppercase tracking-wider transition-colors ${
    active
      ? "text-[color:var(--color-brass)]"
      : "text-[color:var(--color-muted)] hover:text-[color:var(--color-parchment)]"
  }`;
}

function TabRow({
  tabs,
  active,
  paramKey,
  base,
}: {
  tabs: { key: string; label: string }[];
  active: string;
  paramKey: keyof Search;
  base: Search;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={buildHref(base, { [paramKey]: t.key } as Partial<Search>)}
          className={tabClass(active === t.key)}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
