"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { geocode } from "@/lib/geocode";
import { prisma } from "@/lib/prisma";
import {
  answersSchema,
  getAddress,
  getCategoryNames,
  getRoleText,
  isEditable,
  parseAnswers,
  parseSnapshot,
  validateAnswers,
  type Answer,
} from "@/lib/survey";

type Result = { ok: true } | { ok: false; error: string; errors?: Record<string, string> };

function removeUnusedCategories() {
  return prisma.category.deleteMany({ where: { resources: { none: {} } } });
}

export async function setResourceActive(id: string, isActive: boolean): Promise<Result> {
  await requireAdmin();

  try {
    const updated = await prisma.resource.updateMany({
      where: { id },
      data: { isActive: isActive === true },
    });
    if (updated.count === 0) {
      return { ok: false, error: "Not found" };
    }
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  revalidatePath("/admin/resources");
  revalidatePath(`/admin/resources/${id}`);
  return { ok: true };
}

export async function deleteResource(id: string): Promise<Result> {
  await requireAdmin();

  try {
    // the survey response and its image are kept, so only the resource row goes
    const deleted = await prisma.resource.deleteMany({ where: { id } });
    if (deleted.count === 0) {
      return { ok: false, error: "Not found" };
    }
    await removeUnusedCategories();
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  revalidatePath("/admin/resources");
  return { ok: true };
}

export async function updateResource(id: string, data: unknown): Promise<Result> {
  await requireAdmin();

  const parsed = answersSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: "Invalid answers" };
  }

  try {
    const resource = await prisma.resource.findUnique({
      where: { id },
      include: { surveyVersion: { select: { snapshot: true } } },
    });
    if (!resource) {
      return { ok: false, error: "Not found" };
    }

    const snapshot = parseSnapshot(resource.surveyVersion.snapshot);
    const fields = snapshot.fields.filter(isEditable);
    const errors = validateAnswers(fields, parsed.data);
    if (Object.keys(errors).length > 0) {
      return { ok: false, error: "Please fix the highlighted fields", errors };
    }

    // keep answers that can't be edited here, like the terms agreement
    const answers: Record<string, Answer> = parseAnswers(resource.answers);
    fields.forEach((field) => {
      const answer = parsed.data[field.key];
      if (answer) {
        answers[field.key] = answer;
      } else {
        delete answers[field.key];
      }
    });

    const address = getAddress(snapshot, answers);
    let latitude = resource.latitude;
    let longitude = resource.longitude;
    if (address !== resource.address) {
      const coords = address ? await geocode(address) : null;
      latitude = coords?.latitude ?? null;
      longitude = coords?.longitude ?? null;
    }

    const categories = getCategoryNames(snapshot, answers);

    await prisma.$transaction([
      prisma.resource.update({
        where: { id },
        data: {
          name: getRoleText(snapshot, answers, "TITLE") || "Untitled",
          address,
          answers,
          latitude,
          longitude,
          categories: { set: [] },
        },
      }),
      prisma.resource.update({
        where: { id },
        data: {
          categories: {
            connectOrCreate: categories.map((name) => ({
              where: { name },
              create: { name },
            })),
          },
        },
      }),
    ]);
    await removeUnusedCategories();
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  revalidatePath("/admin/resources");
  revalidatePath(`/admin/resources/${id}`);
  return { ok: true };
}
