import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  buildSnapshot,
  getAddress,
  getCategoryNames,
  getRoleText,
  isAnswerable,
  parseSnapshot,
  validateAnswers,
  type Answer,
  type Snapshot,
} from "../src/lib/survey";
import { samples } from "./sample-data";
import { fields, survey } from "./survey-data";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.admin.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Super Admin",
      passwordHash,
      role: "SUPER_ADMIN",
    },
  });

  console.log(`Seeded admin: ${admin.email}`);

  await seedSurvey();
  await seedSamples(admin.id);
}

async function seedSurvey() {
  const existing = await prisma.survey.findFirst({ where: { title: survey.title } });
  if (existing) {
    console.log(`Survey already exists: ${existing.title}`);
    return;
  }

  const created = await prisma.survey.create({
    data: {
      ...survey,
      status: "PUBLISHED",
      fields: {
        create: fields.map((field, index) => {
          const { options = [], ...rest } = field;
          return {
            ...rest,
            order: index,
            options: {
              create: options.map((option, i) => {
                if (typeof option === "string") {
                  return { label: option, value: option, order: i };
                }
                return { ...option, order: i };
              }),
            },
          };
        }),
      },
    },
    include: {
      fields: {
        orderBy: { order: "asc" },
        include: { options: { orderBy: { order: "asc" } } },
      },
    },
  });

  const snapshot = buildSnapshot(created);

  await prisma.surveyVersion.create({
    data: { surveyId: created.id, version: 1, snapshot },
  });

  console.log(`Seeded survey: ${created.title} (${created.fields.length} fields)`);
}

function buildAnswers(snapshot: Snapshot, overrides: Record<string, string | string[]>) {
  const answers: Record<string, Answer> = {};
  snapshot.fields.filter(isAnswerable).forEach((field) => {
    let value: string | string[] = "";
    if (field.type === "MULTI_SELECT") {
      value = field.required ? [field.options[0].value] : [];
    } else if (field.type === "TERMS") {
      value = "yes";
    } else if (field.options.length > 0 && field.required) {
      value = field.options[0].value;
    }
    if (overrides[field.key] !== undefined) {
      value = overrides[field.key];
    }
    answers[field.key] = { value, other: "" };
  });

  const errors = validateAnswers(snapshot.fields, answers);
  if (Object.keys(errors).length > 0) {
    throw new Error(`Sample "${overrides.practiceName}" is invalid: ${JSON.stringify(errors)}`);
  }
  return answers;
}

async function seedSamples(adminId: string) {
  if (process.env.SEED_SAMPLE_DATA === "false") {
    console.log("Skipped sample data");
    return;
  }
  const responses = await prisma.surveyResponse.count();
  if (responses > 0) {
    console.log("Sample data skipped, responses already exist");
    return;
  }

  const version = await prisma.surveyVersion.findFirstOrThrow({
    where: { survey: { title: survey.title } },
    orderBy: { version: "desc" },
  });
  const snapshot = parseSnapshot(version.snapshot);
  const day = 24 * 60 * 60 * 1000;

  for (const sample of samples) {
    const answers = buildAnswers(snapshot, sample.answers);
    const createdAt = new Date(Date.now() - sample.daysAgo * day);
    const isReviewed = sample.status !== "PENDING";

    const response = await prisma.surveyResponse.create({
      data: {
        surveyId: version.surveyId,
        surveyVersionId: version.id,
        answers,
        status: sample.status,
        reviewNote: sample.reviewNote ?? null,
        reviewedById: isReviewed ? adminId : null,
        reviewedAt: isReviewed ? new Date(createdAt.getTime() + day) : null,
        createdAt,
      },
    });

    if (sample.status === "APPROVED") {
      await prisma.resource.create({
        data: {
          responseId: response.id,
          surveyVersionId: version.id,
          name: getRoleText(snapshot, answers, "TITLE"),
          address: getAddress(snapshot, answers),
          answers,
          latitude: sample.latitude ?? null,
          longitude: sample.longitude ?? null,
          isActive: sample.isActive ?? true,
          createdAt: new Date(createdAt.getTime() + day),
          categories: {
            connectOrCreate: getCategoryNames(snapshot, answers).map((name) => ({
              where: { name },
              create: { name },
            })),
          },
        },
      });
    }
  }

  console.log(`Seeded ${samples.length} sample responses`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
