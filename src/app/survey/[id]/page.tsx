import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { parseSnapshot } from "@/lib/survey";
import { SurveyForm } from "@/components/survey-form";
import { SurveyIntro } from "@/components/survey-intro";

export default async function SurveyPage({ params }: PageProps<"/survey/[id]">) {
  const { id } = await params;

  const survey = await prisma.survey.findFirst({
    where: { id, status: "PUBLISHED" },
    include: { versions: { orderBy: { version: "desc" }, take: 1 } },
  });

  if (!survey || survey.versions.length === 0) {
    notFound();
  }

  const snapshot = parseSnapshot(survey.versions[0].snapshot);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <SurveyIntro snapshot={snapshot} />

      <SurveyForm surveyId={survey.id} snapshot={snapshot} />
    </main>
  );
}
