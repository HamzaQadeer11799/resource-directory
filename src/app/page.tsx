import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { Prisma } from "@prisma/client";
import { Search } from "lucide-react";
import { Pagination } from "@/components/pagination";
import { ResourceCard } from "@/components/resource-card";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ViewToggle, type View } from "@/components/view-toggle";
import { prisma } from "@/lib/prisma";
import { parseAnswers, parseSnapshot, type Snapshot } from "@/lib/survey";
import { cn, escapeLike } from "@/lib/utils";

const pageSize = 10;

type Sort = "random" | "az" | "za";

const sorts: { label: string; sort: Sort }[] = [
  { label: "Daily mix", sort: "random" },
  { label: "A–Z", sort: "az" },
  { label: "Z–A", sort: "za" },
];

function getOrder(sort: Sort) {
  if (sort === "az") {
    return Prisma.sql`r."name" ASC, r."id" ASC`;
  }
  if (sort === "za") {
    return Prisma.sql`r."name" DESC, r."id" DESC`;
  }
  // hashing each id with today's date gives a new order every day that stays the same across pages
  const seed = new Date().toISOString().slice(0, 10);
  return Prisma.sql`md5(r."id" || ${seed}::text), r."id"`;
}

async function getResources(q: string, sort: Sort, page: number) {
  let where = Prisma.sql`WHERE r."isActive" = true`;
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where = Prisma.sql`${where} AND (
      r."name" ILIKE ${like}
      OR r."address" ILIKE ${like}
      OR EXISTS (
        SELECT 1 FROM "_CategoryToResource" cr
        JOIN "Category" c ON c."id" = cr."A"
        WHERE cr."B" = r."id" AND c."name" ILIKE ${like}
      )
      OR EXISTS (
        SELECT 1 FROM jsonb_each(r."answers") a
        WHERE a.value->>'value' ILIKE ${like} OR a.value->>'other' ILIKE ${like}
      )
    )`;
  }

  const [countRows, idRows] = await Promise.all([
    prisma.$queryRaw<{ count: number }[]>`
      SELECT COUNT(*)::int AS count FROM "Resource" r ${where}`,
    prisma.$queryRaw<{ id: string }[]>`
      SELECT r."id" FROM "Resource" r ${where}
      ORDER BY ${getOrder(sort)}
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
  ]);

  const rows = await prisma.resource.findMany({
    where: { id: { in: idRows.map((row) => row.id) } },
    include: {
      categories: { select: { name: true }, orderBy: { name: "asc" } },
      surveyVersion: { select: { id: true, snapshot: true } },
    },
  });

  // keep the order from the sorted id query
  const order = idRows.map((row) => row.id);
  rows.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));

  return { total: countRows[0]?.count ?? 0, rows };
}

async function Directory({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  const cookieStore = await cookies();

  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  let sort: Sort = "random";
  if (params.sort === "az" || params.sort === "za") {
    sort = params.sort;
  }
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const view: View = cookieStore.get("view")?.value === "list" ? "list" : "card";

  const { total, rows } = await getResources(q, sort, page);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function hrefFor(next: { page?: number; sort?: Sort; q?: string }) {
    const search = new URLSearchParams();
    const nextQ = next.q ?? q;
    if (nextQ) {
      search.set("q", nextQ);
    }
    const nextSort = next.sort ?? sort;
    if (nextSort !== "random") {
      search.set("sort", nextSort);
    }
    if (next.page && next.page > 1) {
      search.set("page", String(next.page));
    }
    const query = search.toString();
    return query ? `/?${query}` : "/";
  }

  const snapshots = new Map<string, Snapshot>();
  const now = new Date();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <form role="search" className="flex w-full gap-2 lg:max-w-md">
          {sort !== "random" && <input type="hidden" name="sort" value={sort} />}
          <label htmlFor="q" className="sr-only">
            Search resources
          </label>
          <Input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={100}
            placeholder="Search by name, city, specialty..."
            className="h-11"
          />
          <Button type="submit" className="h-11">
            <Search className="size-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Search</span>
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Sort" className="flex gap-1 rounded-lg border p-1">
            {sorts.map((item) => {
              const isActive = item.sort === sort;
              return (
                <Link
                  key={item.sort}
                  href={hrefFor({ sort: item.sort, page: 1 })}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    buttonVariants({ variant: isActive ? "secondary" : "ghost" }),
                    "h-11 min-w-11 px-3",
                  )}
                >
                  <span className="sr-only">Sort </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <ViewToggle view={view} />
        </div>
      </div>

      <p className="text-muted-foreground text-sm" aria-live="polite">
        {total} {total === 1 ? "resource" : "resources"}
        {q && (
          <>
            {" "}
            for &ldquo;{q}&rdquo;{" "}
            <Link
              href={hrefFor({ q: "", page: 1 })}
              className="text-foreground underline underline-offset-4"
            >
              Clear search
            </Link>
          </>
        )}
      </p>

      {rows.length === 0 ? (
        <p className="text-muted-foreground rounded-xl border border-dashed p-8 text-center">
          {q ? "No resources match your search." : "No resources have been published yet."}
        </p>
      ) : (
        <div
          className={cn(
            "grid gap-6",
            view === "card" && "sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4",
          )}
        >
          {rows.map((resource) => {
            let snapshot = snapshots.get(resource.surveyVersion.id);
            if (!snapshot) {
              snapshot = parseSnapshot(resource.surveyVersion.snapshot);
              snapshots.set(resource.surveyVersion.id, snapshot);
            }
            return (
              <ResourceCard
                key={resource.id}
                snapshot={snapshot}
                now={now}
                view={view}
                resource={{
                  name: resource.name,
                  address: resource.address,
                  imagePath: resource.imagePath,
                  answers: parseAnswers(resource.answers),
                  categories: resource.categories.map((category) => category.name),
                }}
              />
            );
          })}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} hrefFor={(next) => hrefFor({ page: next })} />
    </div>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold sm:text-3xl">Find care near you</h1>
          <p className="text-muted-foreground max-w-2xl">
            Browse local practices and providers. Open any listing to see hours, insurance,
            languages and services.
          </p>
        </div>
        <Suspense
          fallback={<p className="text-muted-foreground py-8 text-center">Loading resources...</p>}
        >
          <Directory searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
