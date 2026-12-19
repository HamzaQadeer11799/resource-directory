"use server";

import { after } from "next/server";
import { getBaseUrl } from "@/lib/mail";
import { notifyNewResponse } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { deleteImage, detectImageType, saveImage } from "@/lib/storage";
import {
  answersSchema,
  getRoleText,
  isAnswerable,
  naValue,
  otherValue,
  parseSnapshot,
  validateAnswers,
  validateImage,
  type Answer,
} from "@/lib/survey";

type Result = { ok: true } | { ok: false; error: string; errors?: Record<string, string> };

function readAnswers(formData: FormData) {
  try {
    return answersSchema.safeParse(JSON.parse(String(formData.get("answers") ?? "")));
  } catch {
    return null;
  }
}

export async function submitSurvey(surveyId: string, formData: FormData): Promise<Result> {
  // bots fill every input, people never see this one
  if (formData.get("company")) {
    return { ok: true };
  }

  const parsed = readAnswers(formData);
  if (!parsed || !parsed.success) {
    return { ok: false, error: "Invalid submission" };
  }

  let file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) {
    file = null;
  }

  let imagePath: string | null = null;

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

    const imageField = snapshot.fields.find((field) => field.type === "IMAGE");
    let image: { bytes: Uint8Array; ext: string } | null = null;

    if (imageField) {
      const imageError = validateImage(imageField, file);
      if (imageError) {
        errors[imageField.key] = imageError;
      } else if (file) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const ext = detectImageType(bytes);
        if (ext) {
          image = { bytes, ext };
        } else {
          errors[imageField.key] = "Image must be PNG, JPG or WEBP";
        }
      }
    }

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

    if (image) {
      imagePath = await saveImage(image.bytes, image.ext);
    }

    const response = await prisma.surveyResponse.create({
      data: {
        surveyId: survey.id,
        surveyVersionId: version.id,
        answers: cleaned,
        imagePath,
      },
    });

    // email admins after the reply is sent, so a slow mail server never holds up the person
    const baseUrl = await getBaseUrl();
    after(() =>
      notifyNewResponse({
        id: response.id,
        title: getRoleText(snapshot, cleaned, "TITLE") || "A new practice",
        surveyTitle: snapshot.title,
        baseUrl,
      }),
    );

    return { ok: true };
  } catch (err) {
    console.error(err);
    if (imagePath) {
      await deleteImage(imagePath);
    }
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
