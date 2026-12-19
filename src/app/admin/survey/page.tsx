import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildSnapshot, isSameSnapshot } from "@/lib/survey";
import { cn } from "@/lib/utils";
import { ChangesBadge, SurveyStatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

export default async function SurveysPage() {
  await requireAdmin();

  const surveys = await prisma.survey.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      fields: {
        orderBy: { order: "asc" },
        include: { options: { orderBy: { order: "asc" } } },
      },
      versions: { orderBy: { version: "desc" }, take: 1 },
      _count: { select: { responses: true } },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Surveys</h1>
          <p className="text-muted-foreground">
            Create surveys, then publish them to collect responses.
          </p>
        </div>
        <Link href="/admin/survey/new" className={cn(buttonVariants(), "h-11 px-4")}>
          <Plus className="size-4" aria-hidden="true" />
          New survey
        </Link>
      </div>

      {surveys.length === 0 ? (
        <div className="text-muted-foreground rounded-xl border border-dashed p-10 text-center">
          No surveys yet. Create one to get started.
        </div>
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">Survey</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4">Questions</TableHead>
                <TableHead className="px-4">Responses</TableHead>
                <TableHead className="px-4">Updated</TableHead>
                <TableHead className="px-4">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {surveys.map((survey) => {
                const latest = survey.versions[0];
                const hasChanges = latest
                  ? !isSameSnapshot(latest.snapshot, buildSnapshot(survey))
                  : false;
                const questions = survey.fields.filter(
                  (field) => field.type !== "SECTION_HEADING",
                ).length;
                return (
                  <TableRow key={survey.id}>
                    <TableCell className="max-w-80 px-4 py-3 whitespace-normal">
                      <Link
                        href={`/admin/survey/${survey.id}`}
                        className="font-medium break-words underline-offset-4 hover:underline"
                      >
                        {survey.title}
                      </Link>
                      <p className="text-muted-foreground text-sm">
                        {latest ? `Version ${latest.version}` : "Never published"}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <SurveyStatusBadge status={survey.status} />
                        {hasChanges && <ChangesBadge />}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3">{questions}</TableCell>
                    <TableCell className="px-4 py-3">{survey._count.responses}</TableCell>
                    <TableCell className="px-4 py-3">
                      {dateFormat.format(survey.updatedAt)}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {survey.status === "PUBLISHED" && (
                          <Link
                            href={`/survey/${survey.id}`}
                            target="_blank"
                            className={cn(buttonVariants({ variant: "ghost" }), "h-11 px-4")}
                          >
                            View live<span className="sr-only"> {survey.title}</span>
                          </Link>
                        )}
                        <Link
                          href={`/admin/survey/${survey.id}`}
                          className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
                        >
                          Manage<span className="sr-only"> {survey.title}</span>
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
