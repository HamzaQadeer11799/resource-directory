"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SurveyStatus } from "@prisma/client";
import {
  deleteSurvey,
  duplicateSurvey,
  publishSurvey,
  unpublishSurvey,
} from "@/app/admin/survey/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Props = {
  id: string;
  title: string;
  status: SurveyStatus;
  hasChanges: boolean;
  responseCount: number;
  redirectTo?: string;
};

export function SurveyActions({ id, title, status, hasChanges, responseCount, redirectTo }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError("");
    startTransition(async () => {
      const res = await action();
      if (!res.ok && res.error) {
        setError(res.error);
      }
    });
  }

  function handleDelete() {
    setError("");
    startTransition(async () => {
      const res = await deleteSurvey(id);
      setIsOpen(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (redirectTo) {
        router.push(redirectTo);
      }
    });
  }

  let deleteText = `${title} and all of its questions will be removed for good.`;
  if (responseCount === 1) {
    deleteText = `${title} has 1 response, so it can't be deleted. Unpublish it to stop new submissions.`;
  } else if (responseCount > 1) {
    deleteText = `${title} has ${responseCount} responses, so it can't be deleted. Unpublish it to stop new submissions.`;
  }

  const showPublish = status === "DRAFT" || hasChanges;
  let publishLabel = "Publish";
  if (status === "PUBLISHED") {
    publishLabel = "Publish changes";
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        {showPublish && (
          <Button
            type="button"
            onClick={() => run(() => publishSurvey(id))}
            disabled={isPending}
            className="h-11"
          >
            {publishLabel}
            <span className="sr-only"> {title}</span>
          </Button>
        )}
        {status === "PUBLISHED" && (
          <Button
            type="button"
            variant="outline"
            onClick={() => run(() => unpublishSurvey(id))}
            disabled={isPending}
            className="h-11"
          >
            Unpublish<span className="sr-only"> {title}</span>
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          onClick={() => run(() => duplicateSurvey(id))}
          disabled={isPending}
          className="h-11"
        >
          Duplicate<span className="sr-only"> {title}</span>
        </Button>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger
            render={<Button type="button" variant="destructive" className="h-11" />}
            disabled={isPending}
          >
            Delete<span className="sr-only"> {title}</span>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete this survey?</DialogTitle>
              <DialogDescription>{deleteText}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" className="h-11" />}>
                Cancel
              </DialogClose>
              {responseCount === 0 && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={isPending}
                  className="h-11"
                >
                  {isPending ? "Deleting..." : "Delete"}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      {error && (
        <p role="alert" className="text-destructive max-w-sm text-right text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
