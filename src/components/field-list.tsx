"use client";

import { useState, useTransition } from "react";
import type { CardRole } from "@prisma/client";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { deleteField, moveField } from "@/app/admin/survey/actions";
import { FieldDialog, type EditableField } from "@/components/field-dialog";
import { badgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cardRoleLabels, fieldTypeLabels } from "@/lib/survey-builder";
import { cn } from "@/lib/utils";

type Props = {
  surveyId: string;
  fields: EditableField[];
};

export function FieldList({ surveyId, fields }: Props) {
  const [editing, setEditing] = useState<EditableField | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [deleting, setDeleting] = useState<EditableField | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const roleOwners: Partial<Record<CardRole, string>> = {};
  fields.forEach((field) => {
    if (field.cardRole && !roleOwners[field.cardRole]) {
      roleOwners[field.cardRole] = field.label;
    }
  });

  function openEditor(field: EditableField | null) {
    setEditing(field);
    setEditorKey((prev) => prev + 1);
    setIsEditorOpen(true);
  }

  function handleMove(field: EditableField, direction: "up" | "down") {
    setError("");
    startTransition(async () => {
      const res = await moveField(surveyId, field.id, direction);
      if (!res.ok) {
        setError(res.error);
      }
    });
  }

  function handleDelete() {
    if (!deleting) {
      return;
    }
    const target = deleting;
    setError("");
    startTransition(async () => {
      const res = await deleteField(surveyId, target.id);
      setDeleting(null);
      if (!res.ok) {
        setError(res.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="questions-heading" className="text-lg font-semibold">
          Questions
        </h2>
        <Button type="button" onClick={() => openEditor(null)} className="h-11">
          <Plus className="size-4" aria-hidden="true" />
          Add question
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}

      {fields.length === 0 ? (
        <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
          This survey has no questions yet.
        </p>
      ) : (
        <ol className="flex flex-col rounded-xl border" aria-busy={isPending}>
          {fields.map((field, index) => {
            const isHeading = field.type === "SECTION_HEADING";
            return (
              <li
                key={field.id}
                className={cn(
                  "flex flex-col gap-2 border-b px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between",
                  isHeading && "bg-muted/50",
                )}
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className={cn("text-sm break-words", isHeading && "font-semibold")}>
                    {field.label}
                    {field.required && (
                      <span className="text-destructive" aria-label="required">
                        {" "}
                        *
                      </span>
                    )}
                  </span>
                  <span className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    {fieldTypeLabels[field.type]}
                    {field.options.length > 0 && field.type !== "DAY_OF_WEEK" && (
                      <span>· {field.options.length} options</span>
                    )}
                    {field.cardRole && (
                      <span
                        className={cn(
                          badgeVariants({ variant: "secondary" }),
                          "bg-sky-100 text-sky-900",
                        )}
                      >
                        Card: {cardRoleLabels[field.cardRole]}
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex shrink-0 flex-wrap gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => handleMove(field, "up")}
                    disabled={isPending || index === 0}
                    aria-label={`Move "${field.label}" up`}
                    className="size-11"
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => handleMove(field, "down")}
                    disabled={isPending || index === fields.length - 1}
                    aria-label={`Move "${field.label}" down`}
                    className="size-11"
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openEditor(field)}
                    disabled={isPending}
                    className="h-11"
                  >
                    Edit<span className="sr-only"> &quot;{field.label}&quot;</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDeleting(field)}
                    disabled={isPending}
                    className="text-destructive h-11"
                  >
                    Delete<span className="sr-only"> &quot;{field.label}&quot;</span>
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <FieldDialog
        key={editorKey}
        surveyId={surveyId}
        field={editing}
        roleOwners={roleOwners}
        open={isEditorOpen}
        onOpenChange={setIsEditorOpen}
      />

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this question?</DialogTitle>
            <DialogDescription>
              &quot;{deleting?.label}&quot; will be removed from the survey. Responses already
              submitted keep their answers.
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
  );
}
