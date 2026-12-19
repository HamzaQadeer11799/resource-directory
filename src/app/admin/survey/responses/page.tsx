import Link from "next/link";
import { Prisma, type ResponseStatus } from "@prisma/client";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRoleText, parseAnswers, parseSnapshot } from "@/lib/survey";
import { cn } from "@/lib/utils";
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
import { Pagination } from "@/components/pagination";
import { StatusBadge } from "@/components/status-badge";

const pageSize = 10;

const filters: { label: string; status: ResponseStatus | null }[] = [
  { label: "All", status: null },
  { label: "Pending", status: "PENDING" },
  { label: "Approved", status: "APPROVED" },
  { label: "Rejected", status: "REJECTED" },
];

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

async function getResponses(status: ResponseStatus | null, q: string, page: number) {
  const conditions: Prisma.Sql[] = [];
  if (status) {
    conditions.push(Prisma.sql`r."status" = ${status}::"ResponseStatus"`);
  }
  if (q) {
    const like = `%${escapeLike(q)}%`;
    // match any answer text, including "other" text, across every field
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM jsonb_each(r."answers") a
      WHERE a.value->>'value' ILIKE ${like} OR a.value->>'other' ILIKE ${like}
    )`);
  }

  let where = Prisma.empty;
  if (conditions.length > 0) {
    where = Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`;
  }

  const [countRows, idRows] = await Promise.all([
    prisma.$queryRaw<{ count: number }[]>`
      SELECT COUNT(*)::int AS count FROM "SurveyResponse" r ${where}`,
    prisma.$queryRaw<{ id: string }[]>`
      SELECT r."id" FROM "SurveyResponse" r ${where}
      ORDER BY r."createdAt" DESC
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
  ]);

  const rows = await prisma.surveyResponse.findMany({
    where: { id: { in: idRows.map((row) => row.id) } },
    orderBy: { createdAt: "desc" },
    include: { surveyVersion: { select: { snapshot: true } } },
  });

  return { total: countRows[0]?.count ?? 0, rows };
}

export default async function ResponsesPage({
  searchParams,
}: PageProps<"/admin/survey/responses">) {
  await requireAdmin();

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const statusParam = typeof params.status === "string" ? params.status : "";
  const status = filters.find((filter) => filter.status === statusParam)?.status ?? null;
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const { total, rows } = await getResponses(status, q, page);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function hrefFor(next: { page?: number; status?: ResponseStatus | null }) {
    const search = new URLSearchParams();
    if (q) {
      search.set("q", q);
    }
    const nextStatus = next.status === undefined ? status : next.status;
    if (nextStatus) {
      search.set("status", nextStatus);
    }
    if (next.page && next.page > 1) {
      search.set("page", String(next.page));
    }
    const query = search.toString();
    return query ? `/admin/survey/responses?${query}` : "/admin/survey/responses";
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Responses</h1>
        <p className="text-muted-foreground">Review survey submissions before they go live.</p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <form role="search" className="flex w-full gap-2 lg:max-w-md">
          {status && <input type="hidden" name="status" value={status} />}
          <label htmlFor="q" className="sr-only">
            Search responses
          </label>
          <Input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search by name, city, answer..."
            className="h-11"
          />
          <Button type="submit" className="h-11">
            <Search className="size-4" aria-hidden="true" />
            Search
          </Button>
        </form>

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
          {q || status ? "No responses match your filters." : "No responses yet."}
        </div>
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">Practice</TableHead>
                <TableHead className="px-4">Provider</TableHead>
                <TableHead className="px-4">Submitted</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const snapshot = parseSnapshot(row.surveyVersion.snapshot);
                const answers = parseAnswers(row.answers);
                const title = getRoleText(snapshot, answers, "TITLE") || "Untitled";
                return (
                  <TableRow key={row.id}>
                    <TableCell className="px-4 py-3 font-medium">{title}</TableCell>
                    <TableCell className="px-4 py-3">
                      {getRoleText(snapshot, answers, "SUBTITLE") || "—"}
                    </TableCell>
                    <TableCell className="px-4 py-3">{dateFormat.format(row.createdAt)}</TableCell>
                    <TableCell className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/survey/responses/${row.id}`}
                        className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
                      >
                        View<span className="sr-only"> {title}</span>
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="text-muted-foreground text-sm">
        {total} {total === 1 ? "response" : "responses"}
      </p>

      <Pagination page={page} totalPages={totalPages} hrefFor={(next) => hrefFor({ page: next })} />
    </div>
  );
}
