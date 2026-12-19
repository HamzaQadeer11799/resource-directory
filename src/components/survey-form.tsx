"use client";

import { useState, useTransition, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SurveyField } from "@/components/survey-field";
import { submitSurvey } from "@/app/survey/[id]/actions";
import { track } from "@/lib/analytics";
import {
  validateAnswer,
  validateAnswers,
  validateImage,
  type Answer,
  type Snapshot,
  type SnapshotField,
} from "@/lib/survey";

type Props = {
  surveyId: string;
  snapshot: Snapshot;
  isPreview?: boolean;
};

export function emptyAnswer(field: SnapshotField): Answer {
  if (field.type === "MULTI_SELECT") {
    return { value: [], other: "" };
  }
  return { value: "", other: "" };
}

export function focusField(key: string) {
  const wrapper = document.getElementById(`q-${key}`);
  if (!wrapper) {
    return;
  }
  wrapper.scrollIntoView({ behavior: "smooth", block: "center" });
  const controls = wrapper.querySelectorAll<HTMLElement>(
    "input, textarea, button, [role='checkbox'], [role='radio']",
  );
  const target = Array.from(controls).find(
    (el) => el.tabIndex >= 0 && el.getAttribute("aria-hidden") !== "true",
  );
  target?.focus({ preventScroll: true });
}

export function SurveyForm({ surveyId, snapshot, isPreview = false }: Props) {
  const [answers, setAnswers] = useState<Record<string, Answer>>(() => {
    const initial: Record<string, Answer> = {};
    snapshot.fields.forEach((field) => {
      initial[field.key] = emptyAnswer(field);
    });
    return initial;
  });
  const [image, setImage] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [isDone, setIsDone] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleChange(field: SnapshotField, answer: Answer) {
    setAnswers((prev) => ({ ...prev, [field.key]: answer }));

    // once a field shows an error, re-check it as the user fixes it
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

  function handleImageChange(field: SnapshotField, file: File | null) {
    setImage(file);
    const error = validateImage(field, file);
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

  function showErrors(next: Record<string, string>) {
    setErrors(next);
    const first = snapshot.fields.find((field) => next[field.key]);
    if (first) {
      focusField(first.key);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    const next = validateAnswers(snapshot.fields, answers);
    const imageField = snapshot.fields.find((field) => field.type === "IMAGE");
    if (imageField) {
      const imageError = validateImage(imageField, image);
      if (imageError) {
        next[imageField.key] = imageError;
      }
    }
    if (Object.keys(next).length > 0) {
      setFormError("Please fix the highlighted fields");
      showErrors(next);
      return;
    }

    if (isPreview) {
      setErrors({});
      setFormError("");
      setIsDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const formData = new FormData();
    formData.set("answers", JSON.stringify(answers));
    formData.set("company", String(new FormData(e.currentTarget).get("company") ?? ""));
    if (image) {
      formData.set("image", image);
    }

    startTransition(async () => {
      const res = await submitSurvey(surveyId, formData);
      if (res.ok) {
        track("survey_submitted", {});
        setIsDone(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setFormError(res.error);
      if (res.errors) {
        showErrors(res.errors);
      }
    });
  }

  if (isDone) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-4 rounded-xl border p-8 text-center"
      >
        <CheckCircle2 className="size-12 text-green-600" aria-hidden="true" />
        <h2 className="text-2xl font-semibold">Submission received</h2>
        {isPreview && (
          <p className="text-sm font-medium text-amber-800">
            This is a preview, so nothing was saved.
          </p>
        )}
        <p className="text-muted-foreground max-w-prose whitespace-pre-line">
          {snapshot.closingMessage}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8" noValidate>
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {snapshot.fields.map((field) => (
        <SurveyField
          key={field.key}
          field={field}
          answer={answers[field.key]}
          termsText={snapshot.termsText}
          error={errors[field.key]}
          file={image}
          onChange={(answer) => handleChange(field, answer)}
          onFileChange={(file) => handleImageChange(field, file)}
        />
      ))}

      <div className="flex flex-col gap-3 border-t pt-8">
        {formError && (
          <p role="alert" className="text-destructive text-sm font-medium">
            {formError}
          </p>
        )}
        <Button type="submit" disabled={isPending} className="h-11 w-full sm:w-auto sm:self-start">
          {isPending ? "Submitting..." : "Submit survey"}
        </Button>
      </div>
    </form>
  );
}
