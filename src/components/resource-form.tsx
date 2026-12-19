"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updateResource } from "@/app/admin/resources/actions";
import { SurveyField } from "@/components/survey-field";
import { emptyAnswer, focusField } from "@/components/survey-form";
import { Button } from "@/components/ui/button";
import {
  isEditable,
  validateAnswer,
  validateAnswers,
  type Answer,
  type Snapshot,
  type SnapshotField,
} from "@/lib/survey";

type Props = {
  resourceId: string;
  snapshot: Snapshot;
  initialAnswers: Record<string, Answer>;
};

// drop section headings that have nothing editable under them
function getVisibleFields(fields: SnapshotField[]) {
  const visible: SnapshotField[] = [];
  fields.forEach((field, index) => {
    if (field.type !== "SECTION_HEADING") {
      if (isEditable(field)) {
        visible.push(field);
      }
      return;
    }
    let next = index + 1;
    while (next < fields.length && fields[next].type !== "SECTION_HEADING") {
      if (isEditable(fields[next])) {
        visible.push(field);
        return;
      }
      next++;
    }
  });
  return visible;
}

export function ResourceForm({ resourceId, snapshot, initialAnswers }: Props) {
  const router = useRouter();
  const fields = getVisibleFields(snapshot.fields);
  const editableFields = fields.filter(isEditable);

  const [answers, setAnswers] = useState<Record<string, Answer>>(() => {
    const initial: Record<string, Answer> = {};
    editableFields.forEach((field) => {
      initial[field.key] = initialAnswers[field.key] ?? emptyAnswer(field);
    });
    return initial;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleChange(field: SnapshotField, answer: Answer) {
    setAnswers((prev) => ({ ...prev, [field.key]: answer }));
    setIsSaved(false);

    if (errors[field.key]) {
      const error = validateAnswer(field, answer);
      setErrors((prev) => {
        const next = { ...prev };
        if (error) {
          next[field.key] = error;
        } else {
          delete next[field.key];
        }
        return next;
      });
    }
  }

  function showErrors(next: Record<string, string>) {
    setErrors(next);
    const first = editableFields.find((field) => next[field.key]);
    if (first) {
      focusField(first.key);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    setIsSaved(false);

    const next = validateAnswers(editableFields, answers);
    if (Object.keys(next).length > 0) {
      setFormError("Please fix the highlighted fields");
      showErrors(next);
      return;
    }

    startTransition(async () => {
      const res = await updateResource(resourceId, answers);
      if (res.ok) {
        setErrors({});
        setIsSaved(true);
        router.refresh();
        return;
      }
      setFormError(res.error);
      if (res.errors) {
        showErrors(res.errors);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8" noValidate>
      {fields.map((field) => (
        <SurveyField
          key={field.key}
          field={field}
          answer={answers[field.key] ?? emptyAnswer(field)}
          termsText=""
          error={errors[field.key]}
          onChange={(answer) => handleChange(field, answer)}
        />
      ))}

      <div className="bg-background sticky bottom-0 flex flex-col gap-3 border-t py-4">
        {formError && (
          <p role="alert" className="text-destructive text-sm font-medium">
            {formError}
          </p>
        )}
        {isSaved && (
          <p role="status" className="text-sm font-medium text-green-700">
            Changes saved
          </p>
        )}
        <Button type="submit" disabled={isPending} className="h-11 w-full sm:w-auto sm:self-start">
          {isPending ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
