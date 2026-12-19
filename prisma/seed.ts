import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { buildSnapshot } from "../src/lib/survey";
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

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
