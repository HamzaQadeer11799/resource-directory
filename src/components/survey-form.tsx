"use client";

import { useState } from "react";
import { SurveyField } from "@/components/survey-field";
import type { Answer, Snapshot, SnapshotField } from "@/lib/survey";

type Props = {
  snapshot: Snapshot;
};

function emptyAnswer(field: SnapshotField): Answer {
  if (field.type === "MULTI_SELECT") {
    return { value: [], other: "" };
  }
  return { value: "", other: "" };
}

export function SurveyForm({ snapshot }: Props) {
  const [answers, setAnswers] = useState<Record<string, Answer>>(() => {
    const initial: Record<string, Answer> = {};
    snapshot.fields.forEach((field) => {
      initial[field.key] = emptyAnswer(field);
    });
    return initial;
  });

  function handleChange(key: string, answer: Answer) {
    setAnswers((prev) => ({ ...prev, [key]: answer }));
  }

  return (
    <form className="flex flex-col gap-8" noValidate>
      {snapshot.fields.map((field) => (
        <SurveyField
          key={field.key}
          field={field}
          answer={answers[field.key]}
          termsText={snapshot.termsText}
          onChange={(answer) => handleChange(field.key, answer)}
        />
      ))}
    </form>
  );
}
