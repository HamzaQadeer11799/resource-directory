import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { parseSnapshot } from "@/lib/survey";
import { SurveyForm } from "@/components/survey-form";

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
      <header className="mb-10 flex flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{snapshot.title}</h1>
        {snapshot.introText && (
          <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
            {snapshot.introText}
          </p>
        )}
        {snapshot.deadlineText && <p className="font-medium">{snapshot.deadlineText}</p>}
        {snapshot.contactName && (
          <p className="text-muted-foreground text-sm">
            Questions? Contact {snapshot.contactName}
            {snapshot.contactEmail && (
              <>
                {" at "}
                <a
                  href={`mailto:${snapshot.contactEmail}`}
                  className="underline underline-offset-4"
                >
                  {snapshot.contactEmail}
                </a>
              </>
            )}
          </p>
        )}
        <p className="text-muted-foreground text-sm">
          Fields marked with <span className="text-destructive">*</span> are required.
        </p>
      </header>

      <SurveyForm surveyId={survey.id} snapshot={snapshot} />
    </main>
  );
}
