"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { geocode } from "@/lib/geocode";
import { prisma } from "@/lib/prisma";
import {
  getAddress,
  getCategoryNames,
  getRoleText,
  parseAnswers,
  parseSnapshot,
} from "@/lib/survey";

type Result = { ok: true } | { ok: false; error: string };

export async function reviewResponse(
  id: string,
  decision: "APPROVED" | "REJECTED",
  note: string,
): Promise<Result> {
  const session = await requireAdmin();

  if (decision !== "APPROVED" && decision !== "REJECTED") {
    return { ok: false, error: "Invalid decision" };
  }

  const reviewNote = note.trim().slice(0, 1000) || null;
  const review = {
    status: decision,
    reviewNote,
    reviewedById: session.user.id,
    reviewedAt: new Date(),
  };

  try {
    const response = await prisma.surveyResponse.findUnique({
      where: { id },
      include: { surveyVersion: { select: { snapshot: true } } },
    });

    if (!response) {
      return { ok: false, error: "Not found" };
    }
    if (response.status !== "PENDING") {
      return { ok: false, error: "This response has already been reviewed" };
    }

    if (decision === "REJECTED") {
      const updated = await prisma.surveyResponse.updateMany({
        where: { id, status: "PENDING" },
        data: review,
      });
      if (updated.count === 0) {
        return { ok: false, error: "This response has already been reviewed" };
      }
    } else {
      const snapshot = parseSnapshot(response.surveyVersion.snapshot);
      const answers = parseAnswers(response.answers);
      const address = getAddress(snapshot, answers);
      const categories = getCategoryNames(snapshot, answers);

      // geocode before the transaction so the slow network call doesn't hold it open
      let coords = null;
      if (address) {
        coords = await geocode(address);
      }

      const isApproved = await prisma.$transaction(async (tx) => {
        // only one admin can win if two approve at the same time
        const updated = await tx.surveyResponse.updateMany({
          where: { id, status: "PENDING" },
          data: review,
        });
        if (updated.count === 0) {
          return false;
        }

        await tx.resource.create({
          data: {
            responseId: response.id,
            surveyVersionId: response.surveyVersionId,
            name: getRoleText(snapshot, answers, "TITLE") || "Untitled",
            address,
            answers,
            imagePath: response.imagePath,
            latitude: coords?.latitude ?? null,
            longitude: coords?.longitude ?? null,
            categories: {
              connectOrCreate: categories.map((name) => ({
                where: { name },
                create: { name },
              })),
            },
          },
        });
        return true;
      });

      if (!isApproved) {
        return { ok: false, error: "This response has already been reviewed" };
      }
    }

    revalidatePath("/admin/survey/responses");
    revalidatePath(`/admin/survey/responses/${id}`);
    return { ok: true };
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }
}
