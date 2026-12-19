"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteResource, setResourceActive } from "@/app/admin/resources/actions";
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
  name: string;
  isActive: boolean;
  redirectTo?: string;
};

export function ResourceActions({ id, name, isActive, redirectTo }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);

  function handleToggle() {
    setError("");
    startTransition(async () => {
      const res = await setResourceActive(id, !isActive);
      if (!res.ok) {
        setError(res.error);
      }
    });
  }

  function handleDelete() {
    setError("");
    startTransition(async () => {
      const res = await deleteResource(id);
      if (!res.ok) {
        setError(res.error);
        setIsOpen(false);
        return;
      }
      setIsOpen(false);
      if (redirectTo) {
        router.push(redirectTo);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleToggle}
          disabled={isPending}
          className="h-11"
        >
          {isActive ? "Deactivate" : "Activate"}
          <span className="sr-only"> {name}</span>
        </Button>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger
            render={<Button type="button" variant="destructive" className="h-11" />}
            disabled={isPending}
          >
            Delete<span className="sr-only"> {name}</span>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete this resource?</DialogTitle>
              <DialogDescription>
                {name} will be removed from the directory for good. The original survey response is
                kept. To hide it for now, deactivate it instead.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" className="h-11" />}>
                Cancel
              </DialogClose>
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={isPending}
                className="h-11"
              >
                {isPending ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
