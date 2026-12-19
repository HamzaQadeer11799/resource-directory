import Link from "next/link";
import { Prisma } from "@prisma/client";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { searchResources } from "@/lib/resources";
import { cn } from "@/lib/utils";
import { CategoryFilter } from "@/components/category-filter";
import { Pagination } from "@/components/pagination";
import { ResourceActions } from "@/components/resource-actions";
import { ActiveBadge } from "@/components/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const pageSize = 10;

type Status = "active" | "inactive" | null;

const filters: { label: string; status: Status }[] = [
  { label: "All", status: null },
  { label: "Active", status: "active" },
  { label: "Inactive", status: "inactive" },
];

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

async function getResources(q: string, categoryId: string, status: Status, page: number) {
  const conditions: Prisma.Sql[] = [];
  if (status) {
    conditions.push(Prisma.sql`r."isActive" = ${status === "active"}`);
  }
  if (categoryId) {
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM "_CategoryToResource" cr WHERE cr."B" = r."id" AND cr."A" = ${categoryId}
    )`);
  }
  if (q) {
    conditions.push(searchResources(q));
  }

  let where = Prisma.empty;
  if (conditions.length > 0) {
    where = Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`;
  }

  const [countRows, idRows] = await Promise.all([
    prisma.$queryRaw<{ count: number }[]>`
      SELECT COUNT(*)::int AS count FROM "Resource" r ${where}`,
    prisma.$queryRaw<{ id: string }[]>`
      SELECT r."id" FROM "Resource" r ${where}
      ORDER BY r."name" ASC, r."id" ASC
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
  ]);

  const rows = await prisma.resource.findMany({
    where: { id: { in: idRows.map((row) => row.id) } },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    include: { categories: { select: { name: true }, orderBy: { name: "asc" } } },
  });

  return { total: countRows[0]?.count ?? 0, rows };
}

export default async function ResourcesPage({ searchParams }: PageProps<"/admin/resources">) {
  await requireAdmin();

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const categoryId = typeof params.category === "string" ? params.category : "";
  const status = filters.find((filter) => filter.status === params.status)?.status ?? null;
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const [{ total, rows }, categories] = await Promise.all([
    getResources(q, categoryId, status, page),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, _count: { select: { resources: true } } },
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function hrefFor(next: { page?: number; status?: Status }) {
    const search = new URLSearchParams();
    if (q) {
      search.set("q", q);
    }
    if (categoryId) {
      search.set("category", categoryId);
    }
    const nextStatus = next.status === undefined ? status : next.status;
    if (nextStatus) {
      search.set("status", nextStatus);
    }
    if (next.page && next.page > 1) {
      search.set("page", String(next.page));
    }
    const query = search.toString();
    return query ? `/admin/resources?${query}` : "/admin/resources";
  }

  const hasFilters = Boolean(q || categoryId || status);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Resources</h1>
        <p className="text-muted-foreground">
          Edit, hide or remove resources shown in the public directory.
        </p>
      </div>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row">
          <form role="search" className="flex w-full gap-2 sm:max-w-md">
            {categoryId && <input type="hidden" name="category" value={categoryId} />}
            {status && <input type="hidden" name="status" value={status} />}
            <label htmlFor="q" className="sr-only">
              Search resources
            </label>
            <Input
              id="q"
              name="q"
              type="search"
              defaultValue={q}
              maxLength={100}
              placeholder="Search by name, city, answer..."
              className="h-11"
            />
            <Button type="submit" className="h-11">
              <Search className="size-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Search</span>
            </Button>
          </form>
          <CategoryFilter
            value={categoryId}
            categories={categories.map((category) => ({
              id: category.id,
              name: category.name,
              count: category._count.resources,
            }))}
          />
        </div>

        <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
          {filters.map((filter) => {
            const isActive = filter.status === status;
            return (
              <Link
                key={filter.label}
                href={hrefFor({ status: filter.status, page: 1 })}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  buttonVariants({ variant: isActive ? "default" : "outline" }),
                  "h-11 px-4",
                )}
              >
                {filter.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {rows.length === 0 ? (
        <div className="text-muted-foreground rounded-xl border border-dashed p-10 text-center">
          {hasFilters
            ? "No resources match your filters."
            : "No resources yet. Approve a survey response to add one."}
        </div>
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">Resource</TableHead>
                <TableHead className="px-4">Categories</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4">Updated</TableHead>
                <TableHead className="px-4">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="max-w-72 px-4 py-3 whitespace-normal">
                    <Link
                      href={`/admin/resources/${row.id}`}
                      className="font-medium break-words underline-offset-4 hover:underline"
                    >
                      {row.name}
                    </Link>
                    {row.address && (
                      <p className="text-muted-foreground text-sm break-words">{row.address}</p>
                    )}
                  </TableCell>
                  <TableCell className="max-w-64 px-4 py-3 whitespace-normal">
                    {row.categories.length > 0
                      ? row.categories.map((category) => category.name).join(", ")
                      : "—"}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <ActiveBadge isActive={row.isActive} />
                  </TableCell>
                  <TableCell className="px-4 py-3">{dateFormat.format(row.updatedAt)}</TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex items-start justify-end gap-2">
                      <Link
                        href={`/admin/resources/${row.id}`}
                        className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
                      >
                        Edit<span className="sr-only"> {row.name}</span>
                      </Link>
                      <ResourceActions id={row.id} name={row.name} isActive={row.isActive} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="text-muted-foreground text-sm">
        {total} {total === 1 ? "resource" : "resources"}
      </p>

      <Pagination page={page} totalPages={totalPages} hrefFor={(next) => hrefFor({ page: next })} />
    </div>
  );
}
