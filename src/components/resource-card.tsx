import Image from "next/image";
import type { CardRole } from "@prisma/client";
import { Clock, Globe, Hourglass, MapPin, Navigation, Phone, Users } from "lucide-react";
import { ResourceDetails } from "@/components/resource-details";
import { ResponseAnswers } from "@/components/response-answers";
import type { View } from "@/components/view-toggle";
import { badgeVariants } from "@/components/ui/badge";
import { getHours } from "@/lib/hours";
import { getRoleText, isValidUrl, type Answer, type Snapshot } from "@/lib/survey";
import { cn } from "@/lib/utils";

type Props = {
  resource: {
    name: string;
    address: string;
    imagePath: string | null;
    answers: Record<string, Answer>;
    categories: string[];
  };
  snapshot: Snapshot;
  now: Date;
  view: View;
  distance: number | null;
};

function formatDistance(miles: number) {
  if (miles < 0.1) {
    return "Less than 0.1 mi away";
  }
  if (miles < 10) {
    return `${miles.toFixed(1)} mi away`;
  }
  return `${Math.round(miles)} mi away`;
}

export function ResourceCard({ resource, snapshot, now, view, distance }: Props) {
  const { answers } = resource;

  function text(role: CardRole) {
    const value = getRoleText(snapshot, answers, role);
    return value === "N/A" ? "" : value;
  }

  const subtitle = text("SUBTITLE");
  const description = text("DESCRIPTION");
  const phone = text("PHONE");
  const website = text("WEBSITE");
  const ages = text("AGE_RANGE");
  const waitTime = text("WAIT_TIME");
  const hours = getHours(snapshot, answers, now);

  let imageSrc = "/default-resource.svg";
  if (resource.imagePath) {
    imageSrc = `/api/uploads/${resource.imagePath}`;
  }

  const isList = view === "list";

  return (
    <article
      className={cn(
        "bg-card flex flex-col overflow-hidden rounded-xl border",
        isList && "sm:flex-row",
      )}
    >
      <div className={cn(isList && "relative shrink-0 sm:w-56 lg:w-72")}>
        <Image
          src={imageSrc}
          alt=""
          width={640}
          height={360}
          unoptimized
          className={cn(
            "aspect-video w-full object-cover",
            isList && "sm:absolute sm:inset-0 sm:aspect-auto sm:h-full",
          )}
        />
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg leading-snug font-semibold break-words">{resource.name}</h2>
          {subtitle && <p className="text-muted-foreground text-sm break-words">{subtitle}</p>}
          {distance !== null && (
            <p className="flex items-center gap-1.5 text-sm font-medium">
              <Navigation className="text-muted-foreground size-4" aria-hidden />
              {formatDistance(distance)}
            </p>
          )}
        </div>

        {resource.categories.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Categories">
            {resource.categories.map((category) => (
              <li
                key={category}
                className={cn(badgeVariants({ variant: "secondary" }), "max-w-full")}
              >
                <span className="truncate">{category}</span>
              </li>
            ))}
          </ul>
        )}

        {description && <p className="line-clamp-3 text-sm break-words">{description}</p>}

        <ul
          className={cn(
            "flex flex-col gap-2 text-sm",
            isList && "lg:grid lg:grid-cols-2 lg:gap-x-6",
          )}
        >
          {resource.address && (
            <li className="flex gap-2">
              <MapPin className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="sr-only">Address: </span>
              <span className="break-words">{resource.address}</span>
            </li>
          )}
          {phone && (
            <li className="flex gap-2">
              <Phone className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="sr-only">Phone: </span>
              <a
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                className="underline-offset-4 hover:underline"
              >
                {phone}
              </a>
            </li>
          )}
          {website && isValidUrl(website) && (
            <li className="flex min-w-0 gap-2">
              <Globe className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="sr-only">Website: </span>
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate underline-offset-4 hover:underline"
              >
                {website.replace(/^https?:\/\//, "")}
              </a>
            </li>
          )}
          {hours && (
            <li className="flex gap-2">
              <Clock className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="sr-only">Office hours: </span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{hours.text}</span>
                {hours.isOpen !== null && (
                  <span
                    className={cn(
                      badgeVariants({ variant: "secondary" }),
                      hours.isOpen ? "bg-green-100 text-green-900" : "bg-zinc-100 text-zinc-700",
                    )}
                  >
                    {hours.isOpen ? "Open now" : "Closed"}
                  </span>
                )}
              </span>
            </li>
          )}
          {ages && (
            <li className="flex gap-2">
              <Users className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                <span className="text-muted-foreground">Ages: </span>
                {ages}
              </span>
            </li>
          )}
          {waitTime && (
            <li className="flex gap-2">
              <Hourglass className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                <span className="text-muted-foreground">Average wait: </span>
                {waitTime}
              </span>
            </li>
          )}
        </ul>

        <div className={cn("mt-auto pt-2", isList && "sm:max-w-56")}>
          <ResourceDetails name={resource.name} address={resource.address}>
            <ResponseAnswers
              fields={snapshot.fields.filter(
                (field) => field.type !== "TERMS" && field.type !== "IMAGE",
              )}
              answers={answers}
              imagePath={resource.imagePath}
            />
          </ResourceDetails>
        </div>
      </div>
    </article>
  );
}
