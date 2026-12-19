import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";

async function SurveyLink() {
  const survey = await prisma.survey.findFirst({
    where: { status: "PUBLISHED" },
    orderBy: { updatedAt: "desc" },
    select: { id: true },
  });
  if (!survey) {
    return null;
  }
  return (
    <Link href={`/survey/${survey.id}`} className={buttonVariants({ className: "min-h-11" })}>
      List your practice
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="bg-background border-b">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex min-h-11 items-center text-lg font-semibold">
          Resource Directory
        </Link>
        <Suspense>
          <SurveyLink />
        </Suspense>
      </div>
    </header>
  );
}
