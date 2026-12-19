import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildSnapshot, parseSnapshot } from "@/lib/survey";
import { SurveyForm } from "@/components/survey-form";
import { SurveyIntro } from "@/components/survey-intro";

export default async function PreviewSurveyPage({
  params,
  searchParams,
}: PageProps<"/admin/survey/[id]/preview">) {
  await requireAdmin();

  const { id } = await params;
  const query = await searchParams;
  const versionNumber = Number(query.version);

  const survey = await prisma.survey.findUnique({
    where: { id },
    include: {
      fields: {
        orderBy: { order: "asc" },
        include: { options: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!survey) {
    notFound();
  }

  let snapshot = buildSnapshot(survey);
  let label = "the current draft, including unpublished changes";
  if (Number.isInteger(versionNumber) && versionNumber > 0) {
    const version = await prisma.surveyVersion.findUnique({
      where: { surveyId_version: { surveyId: id, version: versionNumber } },
    });
    if (!version) {
      notFound();
    }
    snapshot = parseSnapshot(version.snapshot);
    label = `version ${version.version}`;
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/admin/survey/${survey.id}`}
        className="text-muted-foreground hover:text-foreground inline-flex min-h-11 w-fit items-center gap-2 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to survey
      </Link>

      <p
        role="status"
        className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
      >
        <Eye className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          You&apos;re previewing {label}. You can fill it in to test the questions, but nothing is
          saved.
        </span>
      </p>

      <div className="mx-auto w-full max-w-3xl rounded-xl border px-4 py-8 sm:px-8">
        <SurveyIntro snapshot={snapshot} />
        {snapshot.fields.length === 0 ? (
          <p className="text-muted-foreground text-center">This survey has no questions yet.</p>
        ) : (
          <SurveyForm surveyId={survey.id} snapshot={snapshot} isPreview />
        )}
      </div>
    </div>
  );
}
