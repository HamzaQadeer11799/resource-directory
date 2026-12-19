import Link from "next/link";
import { notFound } from "next/navigation";
import type { FieldType } from "@prisma/client";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildSnapshot, isSameSnapshot } from "@/lib/survey";
import { updateSurvey } from "@/app/admin/survey/actions";
import { ChangesBadge, SurveyStatusBadge } from "@/components/status-badge";
import { SurveyActions } from "@/components/survey-actions";
import { SurveySettingsForm } from "@/components/survey-settings-form";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

const typeLabels: Record<FieldType, string> = {
  SHORT_TEXT: "Short text",
  LONG_TEXT: "Long text",
  NUMBER: "Number",
  EMAIL: "Email",
  PHONE: "Phone",
  URL: "Website",
  SELECT: "Dropdown",
  RADIO: "Single choice",
  MULTI_SELECT: "Multiple choice",
  TIME: "Time",
  DAY_OF_WEEK: "Day of week",
  IMAGE: "Image upload",
  SECTION_HEADING: "Section",
  TERMS: "Terms checkbox",
};

export default async function ManageSurveyPage({ params }: PageProps<"/admin/survey/[id]">) {
  await requireAdmin();

  const { id } = await params;
  const survey = await prisma.survey.findUnique({
    where: { id },
    include: {
      fields: {
        orderBy: { order: "asc" },
        include: { options: { orderBy: { order: "asc" } } },
      },
      versions: { orderBy: { version: "desc" }, take: 1 },
      _count: { select: { responses: true } },
    },
  });

  if (!survey) {
    notFound();
  }

  const latest = survey.versions[0];
  const hasChanges = latest ? !isSameSnapshot(latest.snapshot, buildSnapshot(survey)) : false;

  let publishNote = "This survey is a draft. Publish it to start collecting responses.";
  if (survey.status === "PUBLISHED" && hasChanges) {
    publishNote =
      "People still see the last published version. Publish your changes to update the live survey.";
  } else if (survey.status === "PUBLISHED") {
    publishNote = "The live survey is up to date.";
  } else if (latest) {
    publishNote = "This survey is unpublished, so it isn't accepting responses.";
  }

  return (
    <div className="flex flex-col gap-8">
      <Link
        href="/admin/survey"
        className="text-muted-foreground hover:text-foreground inline-flex min-h-11 w-fit items-center gap-2 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to surveys
      </Link>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold break-words">{survey.title}</h1>
            <SurveyStatusBadge status={survey.status} />
            {hasChanges && <ChangesBadge />}
          </div>
          <p className="text-muted-foreground text-sm">
            {latest
              ? `Version ${latest.version}, published ${dateFormat.format(latest.createdAt)}`
              : "Never published"}{" "}
            · {survey._count.responses} {survey._count.responses === 1 ? "response" : "responses"}
          </p>
          <p className="text-sm">{publishNote}</p>
          {survey.status === "PUBLISHED" && (
            <Link
              href={`/survey/${survey.id}`}
              target="_blank"
              className="inline-flex min-h-11 w-fit items-center gap-2 text-sm underline underline-offset-4"
            >
              View live survey
              <ExternalLink className="size-4" aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </Link>
          )}
        </div>
        <SurveyActions
          id={survey.id}
          title={survey.title}
          status={survey.status}
          hasChanges={hasChanges}
          responseCount={survey._count.responses}
          redirectTo="/admin/survey"
        />
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="settings-heading" className="flex flex-col gap-4">
          <h2 id="settings-heading" className="text-lg font-semibold">
            Settings
          </h2>
          <SurveySettingsForm
            action={updateSurvey.bind(null, survey.id)}
            submitLabel="Save settings"
            values={{
              title: survey.title,
              introText: survey.introText,
              deadlineText: survey.deadlineText,
              contactName: survey.contactName,
              contactEmail: survey.contactEmail,
              closingMessage: survey.closingMessage,
              termsText: survey.termsText,
            }}
          />
        </section>

        <section aria-labelledby="questions-heading" className="flex flex-col gap-4">
          <h2 id="questions-heading" className="text-lg font-semibold">
            Questions
          </h2>
          {survey.fields.length === 0 ? (
            <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
              This survey has no questions yet.
            </p>
          ) : (
            <ol className="flex flex-col rounded-xl border">
              {survey.fields.map((field) => (
                <li
                  key={field.id}
                  className={
                    field.type === "SECTION_HEADING"
                      ? "bg-muted/50 border-b px-4 py-2 text-sm font-semibold last:border-b-0"
                      : "flex flex-col gap-0.5 border-b px-4 py-3 text-sm last:border-b-0"
                  }
                >
                  {field.type === "SECTION_HEADING" ? (
                    field.label
                  ) : (
                    <>
                      <span className="break-words">
                        {field.label}
                        {field.required && (
                          <span className="text-destructive" aria-label="required">
                            {" "}
                            *
                          </span>
                        )}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {typeLabels[field.type]}
                        {field.options.length > 0 && ` · ${field.options.length} options`}
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
