import Link from "next/link";
import { notFound } from "next/navigation";
import { CardRole } from "@prisma/client";
import { ArrowLeft, ExternalLink, Eye } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildSnapshot, isSameSnapshot } from "@/lib/survey";
import { cardRoleLabels } from "@/lib/survey-builder";
import { cn } from "@/lib/utils";
import { updateSurvey } from "@/app/admin/survey/actions";
import { FieldList } from "@/components/field-list";
import { ChangesBadge, SurveyStatusBadge } from "@/components/status-badge";
import { SurveyActions } from "@/components/survey-actions";
import { SurveySettingsForm } from "@/components/survey-settings-form";
import { buttonVariants } from "@/components/ui/button";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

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
      versions: {
        orderBy: { version: "desc" },
        include: { _count: { select: { responses: true } } },
      },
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

  const fields = survey.fields.map((field) => ({
    id: field.id,
    key: field.key,
    type: field.type,
    label: field.label,
    helpText: field.helpText,
    placeholder: field.placeholder,
    required: field.required,
    allowOther: field.allowOther,
    allowNA: field.allowNA,
    maxWords: field.maxWords,
    pattern: field.pattern,
    patternMessage: field.patternMessage,
    cardRole: field.cardRole,
    options: field.options.map((option) => ({ label: option.label, value: option.value })),
  }));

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
          <div className="flex flex-wrap gap-x-6">
            <Link
              href={`/admin/survey/${survey.id}/preview`}
              className="inline-flex min-h-11 w-fit items-center gap-2 text-sm underline underline-offset-4"
            >
              <Eye className="size-4" aria-hidden="true" />
              Preview draft
            </Link>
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
        <section aria-labelledby="questions-heading">
          <FieldList surveyId={survey.id} fields={fields} />
        </section>

        <div className="flex flex-col gap-8">
          <section aria-labelledby="mapping-heading" className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h2 id="mapping-heading" className="text-lg font-semibold">
                Card mapping
              </h2>
              <p className="text-muted-foreground text-sm">
                Which answer fills each part of a resource card on the home page. Set this from a
                question&apos;s card slot.
              </p>
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl border p-4 text-sm">
              {Object.values(CardRole).map((role) => {
                const field = survey.fields.find((item) => item.cardRole === role);
                return (
                  <div key={role} className="contents">
                    <dt className="text-muted-foreground">{cardRoleLabels[role]}</dt>
                    <dd className={cn("break-words", !field && "text-muted-foreground italic")}>
                      {field ? field.label : "Not set"}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <section aria-labelledby="versions-heading" className="flex flex-col gap-3">
            <h2 id="versions-heading" className="text-lg font-semibold">
              Version history
            </h2>
            {survey.versions.length === 0 ? (
              <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
                Each time you publish, a version is saved here.
              </p>
            ) : (
              <ol className="flex flex-col rounded-xl border">
                {survey.versions.map((version) => (
                  <li
                    key={version.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-sm last:border-b-0"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">
                        Version {version.version}
                        {version.id === latest?.id && survey.status === "PUBLISHED" && (
                          <span className="text-muted-foreground font-normal"> · live</span>
                        )}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {dateFormat.format(version.createdAt)} · {version._count.responses}{" "}
                        {version._count.responses === 1 ? "response" : "responses"}
                      </span>
                    </div>
                    <Link
                      href={`/admin/survey/${survey.id}/preview?version=${version.version}`}
                      className={cn(buttonVariants({ variant: "ghost" }), "h-11 px-3")}
                    >
                      Preview<span className="sr-only"> version {version.version}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>

      <section aria-labelledby="settings-heading" className="flex max-w-3xl flex-col gap-4">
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
    </div>
  );
}
