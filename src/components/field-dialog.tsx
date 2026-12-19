"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { CardRole, FieldType } from "@prisma/client";
import { saveField } from "@/app/admin/survey/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  canHaveNA,
  canLimitWords,
  canUsePattern,
  cardRoleLabels,
  fieldTypeLabels,
  formatOptions,
  getRoles,
  hasOptions,
  parseOptions,
} from "@/lib/survey-builder";

export type EditableField = {
  id: string;
  key: string;
  type: FieldType;
  label: string;
  helpText: string;
  placeholder: string;
  required: boolean;
  allowOther: boolean;
  allowNA: boolean;
  maxWords: number | null;
  pattern: string | null;
  patternMessage: string | null;
  cardRole: CardRole | null;
  options: { label: string; value: string }[];
};

type Props = {
  surveyId: string;
  field: EditableField | null;
  roleOwners: Partial<Record<CardRole, string>>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const typeItems = Object.values(FieldType).map((type) => ({
  label: fieldTypeLabels[type],
  value: type,
}));

function Row({
  id,
  label,
  help,
  error,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {help && (
        <p id={`${id}-help`} className="text-muted-foreground text-sm">
          {help}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

function Toggle({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Checkbox id={id} checked={checked} onCheckedChange={(next) => onChange(next === true)} />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  );
}

export function FieldDialog({ surveyId, field, roleOwners, open, onOpenChange }: Props) {
  const [type, setType] = useState<FieldType>(field?.type ?? "SHORT_TEXT");
  const [label, setLabel] = useState(field?.label ?? "");
  const [helpText, setHelpText] = useState(field?.helpText ?? "");
  const [placeholder, setPlaceholder] = useState(field?.placeholder ?? "");
  const [required, setRequired] = useState(field?.required ?? false);
  const [allowOther, setAllowOther] = useState(field?.allowOther ?? false);
  const [allowNA, setAllowNA] = useState(field?.allowNA ?? false);
  const [maxWords, setMaxWords] = useState(field?.maxWords ? String(field.maxWords) : "");
  const [pattern, setPattern] = useState(field?.pattern ?? "");
  const [patternMessage, setPatternMessage] = useState(field?.patternMessage ?? "");
  const [cardRole, setCardRole] = useState<CardRole | null>(field?.cardRole ?? null);
  const [optionsText, setOptionsText] = useState(formatOptions(field?.options ?? []));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [isPending, startTransition] = useTransition();

  const roles = getRoles(type);
  const roleItems = [
    { label: "None", value: "none" },
    ...roles.map((role) => ({ label: cardRoleLabels[role], value: role })),
  ];
  const isHeading = type === "SECTION_HEADING";

  let roleHelp = "Shows this answer in that part of the home page card.";
  const owner = cardRole ? roleOwners[cardRole] : undefined;
  if (owner && owner !== field?.label) {
    roleHelp = `"${owner}" fills this slot now. Saving moves it to this question.`;
  }

  function handleTypeChange(next: FieldType) {
    setType(next);
    if (cardRole && !getRoles(next).includes(cardRole)) {
      setCardRole(null);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    if (!label.trim()) {
      setErrors({ label: "Question text is required" });
      return;
    }

    const input = {
      type,
      label,
      helpText,
      placeholder,
      required,
      allowOther,
      allowNA,
      maxWords: maxWords ? Number(maxWords) : null,
      pattern,
      patternMessage,
      cardRole,
      options: parseOptions(optionsText),
    };

    startTransition(async () => {
      const res = await saveField(surveyId, field?.id ?? null, input);
      if (res.ok) {
        setErrors({});
        onOpenChange(false);
        return;
      }
      setFormError(res.error);
      setErrors(res.errors ?? {});
    });
  }

  function describedBy(name: string, hasHelp: boolean) {
    const ids: string[] = [];
    if (hasHelp) {
      ids.push(`field-${name}-help`);
    }
    if (errors[name]) {
      ids.push(`field-${name}-error`);
    }
    return ids.join(" ") || undefined;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b p-4 pr-12">
          <DialogTitle className="text-lg font-semibold">
            {field ? "Edit question" : "Add question"}
          </DialogTitle>
          <DialogDescription>
            {field
              ? `Saved answers use the key "${field.key}", which doesn't change.`
              : "New questions are added at the end. Move them into place afterwards."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-col gap-5 overflow-y-auto p-4">
            <Row id="field-type" label="Type">
              <Select
                items={typeItems}
                value={type}
                onValueChange={(next) => {
                  if (next) {
                    handleTypeChange(next);
                  }
                }}
              >
                <SelectTrigger id="field-type" className="h-11 w-full sm:max-w-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {typeItems.map((item) => (
                    <SelectItem key={item.value} value={item.value} className="min-h-11">
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Row>

            <Row id="field-label" label={isHeading ? "Heading" : "Question"} error={errors.label}>
              <Textarea
                id="field-label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                rows={2}
                aria-invalid={errors.label ? true : undefined}
                aria-describedby={describedBy("label", false)}
              />
            </Row>

            {!isHeading && (
              <Row
                id="field-helpText"
                label="Help text"
                help="Optional hint shown under the question."
                error={errors.helpText}
              >
                <Input
                  id="field-helpText"
                  value={helpText}
                  onChange={(e) => setHelpText(e.target.value)}
                  className="h-11"
                  aria-describedby={describedBy("helpText", true)}
                />
              </Row>
            )}

            {canUsePattern(type) && (
              <Row id="field-placeholder" label="Placeholder" error={errors.placeholder}>
                <Input
                  id="field-placeholder"
                  value={placeholder}
                  onChange={(e) => setPlaceholder(e.target.value)}
                  className="h-11"
                />
              </Row>
            )}

            {hasOptions(type) && (
              <Row
                id="field-options"
                label="Options"
                help="One per line. To save a different value, write it after a bar, like: Illinois | IL"
                error={errors.options}
              >
                <Textarea
                  id="field-options"
                  value={optionsText}
                  onChange={(e) => setOptionsText(e.target.value)}
                  rows={6}
                  aria-invalid={errors.options ? true : undefined}
                  aria-describedby={describedBy("options", true)}
                />
              </Row>
            )}

            {!isHeading && (
              <div className="flex flex-col">
                <Toggle
                  id="field-required"
                  label="Required"
                  checked={required}
                  onChange={setRequired}
                />
                {hasOptions(type) && (
                  <Toggle
                    id="field-allowOther"
                    label='Add an "Other" option with a text box'
                    checked={allowOther}
                    onChange={setAllowOther}
                  />
                )}
                {canHaveNA(type) && (
                  <Toggle
                    id="field-allowNA"
                    label='Add an "N/A" option'
                    checked={allowNA}
                    onChange={setAllowNA}
                  />
                )}
              </div>
            )}

            {canLimitWords(type) && (
              <Row id="field-maxWords" label="Word limit" help="Optional." error={errors.maxWords}>
                <Input
                  id="field-maxWords"
                  type="number"
                  min={1}
                  max={5000}
                  value={maxWords}
                  onChange={(e) => setMaxWords(e.target.value)}
                  className="h-11 w-32"
                  aria-describedby={describedBy("maxWords", true)}
                />
              </Row>
            )}

            {canUsePattern(type) && (
              <div className="grid gap-5 sm:grid-cols-2">
                <Row
                  id="field-pattern"
                  label="Format rule"
                  help="Optional regular expression, like ^\d{5}$"
                  error={errors.pattern}
                >
                  <Input
                    id="field-pattern"
                    value={pattern}
                    onChange={(e) => setPattern(e.target.value)}
                    className="h-11 font-mono"
                    aria-invalid={errors.pattern ? true : undefined}
                    aria-describedby={describedBy("pattern", true)}
                  />
                </Row>
                <Row
                  id="field-patternMessage"
                  label="Format error message"
                  help="Shown when the answer doesn't match."
                  error={errors.patternMessage}
                >
                  <Input
                    id="field-patternMessage"
                    value={patternMessage}
                    onChange={(e) => setPatternMessage(e.target.value)}
                    className="h-11"
                  />
                </Row>
              </div>
            )}

            {roles.length > 0 && (
              <Row id="field-cardRole" label="Card slot" help={roleHelp} error={errors.cardRole}>
                <Select
                  items={roleItems}
                  value={cardRole ?? "none"}
                  onValueChange={(next) => {
                    const role = roles.find((item) => item === next);
                    setCardRole(role ?? null);
                  }}
                >
                  <SelectTrigger
                    id="field-cardRole"
                    className="h-11 w-full sm:max-w-xs"
                    aria-describedby={describedBy("cardRole", true)}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roleItems.map((item) => (
                      <SelectItem key={item.value} value={item.value} className="min-h-11">
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Row>
            )}
          </div>

          <DialogFooter className="m-0 flex-col items-stretch gap-3 rounded-none sm:flex-row sm:items-center sm:justify-end">
            {formError && (
              <p role="alert" className="text-destructive text-sm font-medium sm:mr-auto">
                {formError}
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-11"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending} className="h-11">
              {isPending ? "Saving..." : "Save question"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
