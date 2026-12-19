import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRoleText, parseAnswers, parseSnapshot } from "@/lib/survey";
import { ResponseAnswers } from "@/components/response-answers";
import { StatusBadge } from "@/components/status-badge";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export default async function ResponsePage({ params }: PageProps<"/admin/survey/responses/[id]">) {
  await requireAdmin();

  const { id } = await params;
  const response = await prisma.surveyResponse.findUnique({
    where: { id },
    include: { surveyVersion: { select: { version: true, snapshot: true } } },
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
