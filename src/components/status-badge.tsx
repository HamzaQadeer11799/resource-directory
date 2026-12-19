import type { ResponseStatus, SurveyStatus } from "@prisma/client";
import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const styles: Record<ResponseStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "bg-amber-100 text-amber-900" },
  APPROVED: { label: "Approved", className: "bg-green-100 text-green-900" },
  REJECTED: { label: "Rejected", className: "bg-red-100 text-red-900" },
};

export function StatusBadge({ status }: { status: ResponseStatus }) {
  const style = styles[status];
  return (
    <span className={cn(badgeVariants({ variant: "secondary" }), style.className)}>
      {style.label}
    </span>
  );
}

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={cn(
        badgeVariants({ variant: "secondary" }),
        isActive ? "bg-green-100 text-green-900" : "bg-zinc-100 text-zinc-700",
      )}
    >
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

export function SurveyStatusBadge({ status }: { status: SurveyStatus }) {
  return (
    <span
      className={cn(
        badgeVariants({ variant: "secondary" }),
        status === "PUBLISHED" ? "bg-green-100 text-green-900" : "bg-zinc-100 text-zinc-700",
      )}
    >
      {status === "PUBLISHED" ? "Published" : "Draft"}
    </span>
  );
}

export function ChangesBadge() {
  return (
    <span className={cn(badgeVariants({ variant: "secondary" }), "bg-amber-100 text-amber-900")}>
      Unpublished changes
    </span>
  );
}
