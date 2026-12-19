"use client";

import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reviewResponse } from "@/app/admin/survey/responses/[id]/actions";

export function ReviewPanel({ responseId }: { responseId: string }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [decision, setDecision] = useState<"APPROVED" | "REJECTED" | null>(null);

  function handleReview(next: "APPROVED" | "REJECTED") {
    setError("");
    setDecision(next);
    startTransition(async () => {
      const res = await reviewResponse(responseId, next, note);
      if (!res.ok) {
        setError(res.error);
      }
    });
  }

  return (
    <section
      aria-labelledby="review-heading"
      className="flex flex-col gap-4 rounded-xl border p-4 sm:p-6"
    >
      <h2 id="review-heading" className="text-lg font-semibold">
        Review
      </h2>
      <p className="text-muted-foreground text-sm">
        Approving publishes this response as a live resource on the home page.
      </p>

      <div className="flex flex-col gap-2">
        <Label htmlFor="review-note">Note (optional)</Label>
        <Textarea
          id="review-note"
          value={note}
          maxLength={1000}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note for other admins"
          className="min-h-24"
        />
      </div>

      {error && (
        <p role="alert" className="text-destructive text-sm font-medium">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          className="h-11"
          disabled={isPending}
          onClick={() => handleReview("APPROVED")}
        >
          <Check className="size-4" aria-hidden="true" />
          {isPending && decision === "APPROVED" ? "Approving..." : "Approve"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="text-destructive h-11"
          disabled={isPending}
          onClick={() => handleReview("REJECTED")}
        >
          <X className="size-4" aria-hidden="true" />
          {isPending && decision === "REJECTED" ? "Rejecting..." : "Reject"}
        </Button>
      </div>
    </section>
  );
}
