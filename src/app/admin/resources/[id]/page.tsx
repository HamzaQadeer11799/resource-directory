import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseAnswers, parseSnapshot } from "@/lib/survey";
import { ResourceActions } from "@/components/resource-actions";
import { ResourceForm } from "@/components/resource-form";
import { ActiveBadge } from "@/components/status-badge";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export default async function EditResourcePage({ params }: PageProps<"/admin/resources/[id]">) {
  await requireAdmin();

  const { id } = await params;
  const resource = await prisma.resource.findUnique({
    where: { id },
    include: {
      categories: { select: { name: true }, orderBy: { name: "asc" } },
      surveyVersion: { select: { snapshot: true } },
    },
  });

  if (!resource) {
    notFound();
  }

  const snapshot = parseSnapshot(resource.surveyVersion.snapshot);

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/resources"
        className="text-muted-foreground hover:text-foreground inline-flex min-h-11 w-fit items-center gap-2 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to resources
      </Link>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold break-words">{resource.name}</h1>
            <ActiveBadge isActive={resource.isActive} />
          </div>
          <p className="text-muted-foreground text-sm">
            Last updated {dateFormat.format(resource.updatedAt)} ·{" "}
            <Link
              href={`/admin/survey/responses/${resource.responseId}`}
              className="text-foreground underline underline-offset-4"
            >
              View original response
            </Link>
          </p>
        </div>
        <ResourceActions
          id={resource.id}
          name={resource.name}
          isActive={resource.isActive}
          redirectTo="/admin/resources"
        />
      </div>

      <section
        aria-label="Directory details"
        className="bg-muted/40 flex flex-col gap-4 rounded-xl border p-4 text-sm sm:flex-row sm:p-6"
      >
        <Image
          src={resource.imagePath ? `/api/uploads/${resource.imagePath}` : "/default-resource.svg"}
          alt=""
          width={240}
          height={135}
          unoptimized
          className="aspect-video w-full rounded-lg border object-cover sm:w-60"
        />
        <dl className="grid content-start gap-x-6 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)]">
          <dt className="text-muted-foreground font-medium">Address</dt>
          <dd className="break-words">{resource.address || "—"}</dd>
          <dt className="text-muted-foreground font-medium">Categories</dt>
          <dd>{resource.categories.map((category) => category.name).join(", ") || "—"}</dd>
          <dt className="text-muted-foreground font-medium">Location</dt>
          <dd>
            {resource.latitude !== null && resource.longitude !== null ? (
              `${resource.latitude.toFixed(5)}, ${resource.longitude.toFixed(5)}`
            ) : (
              <span className="text-amber-800">
                Not found, so distance won&apos;t show for this resource
              </span>
            )}
          </dd>
        </dl>
      </section>

      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Edit details</h2>
        <p className="text-muted-foreground text-sm">
          The name, address and categories update from these answers when you save. Changing the
          address looks up its location again.
        </p>
      </div>

      <ResourceForm
        resourceId={resource.id}
        snapshot={snapshot}
        initialAnswers={parseAnswers(resource.answers)}
      />
    </div>
  );
}
