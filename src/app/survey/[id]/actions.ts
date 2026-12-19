"use server";

import { prisma } from "@/lib/prisma";
import {
  answersSchema,
  isAnswerable,
  naValue,
  otherValue,
  parseSnapshot,
  validateAnswers,
  type Answer,
} from "@/lib/survey";

type Result = { ok: true } | { ok: false; error: string; errors?: Record<string, string> };

export async function submitSurvey(
  surveyId: string,
  input: unknown,
  honeypot: string,
): Promise<Result> {
  // bots fill every input, people never see this one
  if (honeypot) {
    return { ok: true };
  }

  const parsed = answersSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid submission" };
  }

  try {
    const survey = await prisma.survey.findFirst({
      where: { id: surveyId, status: "PUBLISHED" },
      include: { versions: { orderBy: { version: "desc" }, take: 1 } },
    });

    if (!survey || survey.versions.length === 0) {
      return { ok: false, error: "This survey is no longer available" };
    }

    const version = survey.versions[0];
    const snapshot = parseSnapshot(version.snapshot);
    const answers = parsed.data;

    const errors = validateAnswers(snapshot.fields, answers);
    if (Object.keys(errors).length > 0) {
      return { ok: false, error: "Please fix the highlighted fields", errors };
    }

    const cleaned: Record<string, Answer> = {};
    snapshot.fields.filter(isAnswerable).forEach((field) => {
      const answer = answers[field.key];
      if (!answer) {
        return;
      }

      let value = answer.value;
      if (typeof value === "string") {
        value = value.trim();
      }

      let hasOther = value === otherValue;
      if (Array.isArray(value)) {
        hasOther = value.includes(otherValue);
      }

      let other = "";
      if (hasOther && value !== naValue) {
        other = answer.other.trim();
      }

      cleaned[field.key] = { value, other };
    });

    await prisma.surveyResponse.create({
      data: {
        surveyId: survey.id,
        surveyVersionId: version.id,
        answers: cleaned,
      },
    });

    return { ok: true };
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
