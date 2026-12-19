import { Suspense } from "react";
import { connection } from "next/server";
import { ResourceCard } from "@/components/resource-card";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { prisma } from "@/lib/prisma";
import { parseAnswers, parseSnapshot, type Snapshot } from "@/lib/survey";

async function ResourceList() {
  await connection();

  const resources = await prisma.resource.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: {
      categories: { select: { name: true }, orderBy: { name: "asc" } },
      surveyVersion: { select: { id: true, snapshot: true } },
    },
  });

  if (resources.length === 0) {
    return (
      <p className="text-muted-foreground rounded-xl border border-dashed p-8 text-center">
        No resources have been published yet.
      </p>
    );
  }

  const snapshots = new Map<string, Snapshot>();
  const now = new Date();

  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {resources.map((resource) => {
        let snapshot = snapshots.get(resource.surveyVersion.id);
        if (!snapshot) {
          snapshot = parseSnapshot(resource.surveyVersion.snapshot);
          snapshots.set(resource.surveyVersion.id, snapshot);
        }
        return (
          <ResourceCard
            key={resource.id}
            snapshot={snapshot}
            now={now}
            resource={{
              name: resource.name,
              address: resource.address,
              imagePath: resource.imagePath,
              answers: parseAnswers(resource.answers),
              categories: resource.categories.map((category) => category.name),
            }}
          />
        );
      })}
    </div>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold sm:text-3xl">Find care near you</h1>
          <p className="text-muted-foreground max-w-2xl">
            Browse local practices and providers. Open any listing to see hours, insurance,
            languages and services.
          </p>
        </div>
        <Suspense
          fallback={<p className="text-muted-foreground py-8 text-center">Loading resources...</p>}
        >
          <ResourceList />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
