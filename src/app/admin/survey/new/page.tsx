import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createSurvey } from "@/app/admin/survey/actions";
import { SurveySettingsForm } from "@/components/survey-settings-form";

export default async function NewSurveyPage() {
  await requireAdmin();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link
        href="/admin/survey"
        className="text-muted-foreground hover:text-foreground inline-flex min-h-11 w-fit items-center gap-2 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to surveys
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">New survey</h1>
        <p className="text-muted-foreground">
          Set the title and the messages people see before and after they respond.
        </p>
      </div>
      <SurveySettingsForm action={createSurvey} submitLabel="Create survey" />
    </div>
  );
}
