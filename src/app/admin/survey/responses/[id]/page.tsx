import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRoleText, parseAnswers, parseSnapshot } from "@/lib/survey";
import { ResponseAnswers } from "@/components/response-answers";
import { ReviewPanel } from "@/components/review-panel";
import { StatusBadge } from "@/components/status-badge";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export default async function ResponsePage({ params }: PageProps<"/admin/survey/responses/[id]">) {
  await requireAdmin();

  const { id } = await params;
  const response = await prisma.surveyResponse.findUnique({
    where: { id },
    include: {
      surveyVersion: { select: { version: true, snapshot: true } },
      reviewedBy: { select: { name: true } },
      resource: { select: { latitude: true } },
    },
  });

  if (!response) {
    notFound();
  }

  const snapshot = parseSnapshot(response.surveyVersion.snapshot);
  const answers = parseAnswers(response.answers);
  const title = getRoleText(snapshot, answers, "TITLE") || "Untitled response";

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/survey/responses"
        className="text-muted-foreground hover:text-foreground inline-flex min-h-11 w-fit items-center gap-2 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to responses
      </Link>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold break-words">{title}</h1>
          <StatusBadge status={response.status} />
        </div>
        <p className="text-muted-foreground text-sm">
          Submitted {dateFormat.format(response.createdAt)} · {snapshot.title} (version{" "}
          {response.surveyVersion.version})
        </p>
      </div>

      {response.status === "PENDING" ? (
        <ReviewPanel responseId={response.id} />
      ) : (
        <section
          aria-label="Review details"
          className="bg-muted/40 flex flex-col gap-2 rounded-xl border p-4 text-sm sm:p-6"
        >
          <p>
            <span className="font-medium">
              {response.status === "APPROVED" ? "Approved" : "Rejected"}
            </span>{" "}
            by {response.reviewedBy?.name ?? "a deleted admin"}
            {response.reviewedAt && <> on {dateFormat.format(response.reviewedAt)}</>}
          </p>
          {response.reviewNote && (
            <p className="whitespace-pre-line">
              <span className="font-medium">Note:</span> {response.reviewNote}
            </p>
          )}
          {response.resource && response.resource.latitude === null && (
            <p className="text-amber-800">
              The address couldn&apos;t be located, so distance won&apos;t show for this resource.
            </p>
          )}
        </section>
      )}

      <div className="rounded-xl border p-4 sm:p-6">
        <ResponseAnswers
          fields={snapshot.fields}
          answers={answers}
          imagePath={response.imagePath}
        />
      </div>
    </div>
  );
}
