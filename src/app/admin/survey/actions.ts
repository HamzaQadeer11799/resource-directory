"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildSnapshot, isSameSnapshot } from "@/lib/survey";

type Result = { ok: true } | { ok: false; error: string };

export type SettingsState = {
  error: string;
  errors: Record<string, string>;
  isSaved: boolean;
  // sent back on errors so the form keeps what was typed
  values?: Record<string, string>;
};

const settingsSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Use 200 characters or fewer"),
  introText: z.string().trim().max(5000, "Use 5000 characters or fewer"),
  deadlineText: z.string().trim().max(500, "Use 500 characters or fewer"),
  contactName: z.string().trim().max(200, "Use 200 characters or fewer"),
  contactEmail: z.union([z.literal(""), z.email("Enter a valid email address")]),
  closingMessage: z.string().trim().max(2000, "Use 2000 characters or fewer"),
  termsText: z.string().trim().max(10000, "Use 10000 characters or fewer"),
});

function getValues(formData: FormData) {
  const values: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (typeof value === "string") {
      values[key] = value;
    }
  });
  return values;
}

function readSettings(formData: FormData) {
  const text = (name: string) => String(formData.get(name) ?? "");
  return settingsSchema.safeParse({
    title: text("title"),
    introText: text("introText"),
    deadlineText: text("deadlineText"),
    contactName: text("contactName"),
    contactEmail: text("contactEmail").trim(),
    closingMessage: text("closingMessage"),
    termsText: text("termsText"),
  });
}

function getErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  error.issues.forEach((issue) => {
    const key = String(issue.path[0]);
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  });
  return errors;
}

function getSurvey(id: string) {
  return prisma.survey.findUnique({
    where: { id },
    include: {
      fields: {
        orderBy: { order: "asc" },
        include: { options: { orderBy: { order: "asc" } } },
      },
      versions: { orderBy: { version: "desc" }, take: 1 },
    },
  });
}

function refresh(id?: string) {
  revalidatePath("/admin/survey");
  if (id) {
    revalidatePath(`/admin/survey/${id}`);
  }
}

export async function createSurvey(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  await requireAdmin();

  const parsed = readSettings(formData);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields",
      errors: getErrors(parsed.error),
      isSaved: false,
      values: getValues(formData),
    };
  }

  let id = "";
  try {
    const survey = await prisma.survey.create({ data: parsed.data });
    id = survey.id;
  } catch (err) {
    console.error(err);
    return {
      error: "Something went wrong",
      errors: {},
      isSaved: false,
      values: getValues(formData),
    };
  }

  refresh();
  redirect(`/admin/survey/${id}`);
}

export async function updateSurvey(
  id: string,
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  await requireAdmin();

  const parsed = readSettings(formData);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields",
      errors: getErrors(parsed.error),
      isSaved: false,
      values: getValues(formData),
    };
  }

  try {
    const updated = await prisma.survey.updateMany({ where: { id }, data: parsed.data });
    if (updated.count === 0) {
      return { error: "Not found", errors: {}, isSaved: false };
    }
  } catch (err) {
    console.error(err);
    return {
      error: "Something went wrong",
      errors: {},
      isSaved: false,
      values: getValues(formData),
    };
  }

  refresh(id);
  return { error: "", errors: {}, isSaved: true };
}

export async function publishSurvey(id: string): Promise<Result> {
  await requireAdmin();

  try {
    const survey = await getSurvey(id);
    if (!survey) {
      return { ok: false, error: "Not found" };
    }

    const snapshot = buildSnapshot(survey);
    if (!snapshot.fields.some((field) => field.type !== "SECTION_HEADING")) {
      return { ok: false, error: "Add at least one question before publishing" };
    }

    const latest = survey.versions[0];
    const isUnchanged = latest && isSameSnapshot(latest.snapshot, snapshot);
    if (isUnchanged && survey.status === "PUBLISHED") {
      return { ok: false, error: "There are no changes to publish" };
    }

    // a new version only when something changed, so republishing an unchanged survey reuses it
    await prisma.$transaction(async (tx) => {
      if (!isUnchanged) {
        await tx.surveyVersion.create({
          data: { surveyId: id, version: (latest?.version ?? 0) + 1, snapshot },
        });
      }
      await tx.survey.update({ where: { id }, data: { status: "PUBLISHED" } });
    });
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  refresh(id);
  return { ok: true };
}

export async function unpublishSurvey(id: string): Promise<Result> {
  await requireAdmin();

  try {
    const updated = await prisma.survey.updateMany({ where: { id }, data: { status: "DRAFT" } });
    if (updated.count === 0) {
      return { ok: false, error: "Not found" };
    }
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  refresh(id);
  return { ok: true };
}

export async function duplicateSurvey(id: string): Promise<Result> {
  await requireAdmin();

  let copyId = "";
  try {
    const survey = await getSurvey(id);
    if (!survey) {
      return { ok: false, error: "Not found" };
    }

    const copy = await prisma.survey.create({
      data: {
        title: `${survey.title} (copy)`.slice(0, 200),
        introText: survey.introText,
        deadlineText: survey.deadlineText,
        contactName: survey.contactName,
        contactEmail: survey.contactEmail,
        closingMessage: survey.closingMessage,
        termsText: survey.termsText,
        fields: {
          create: survey.fields.map((field) => ({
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
            order: field.order,
            options: {
              create: field.options.map((option) => ({
                label: option.label,
                value: option.value,
                order: option.order,
              })),
            },
          })),
        },
      },
    });
    copyId = copy.id;
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  refresh();
  redirect(`/admin/survey/${copyId}`);
}

export async function deleteSurvey(id: string): Promise<Result> {
  await requireAdmin();

  try {
    const responses = await prisma.surveyResponse.count({ where: { surveyId: id } });
    if (responses > 0) {
      return {
        ok: false,
        error: "This survey has responses, so it can't be deleted. Unpublish it instead.",
      };
    }
    const deleted = await prisma.survey.deleteMany({ where: { id } });
    if (deleted.count === 0) {
      return { ok: false, error: "Not found" };
    }
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  refresh();
  return { ok: true };
}
