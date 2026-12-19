"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ImageInput } from "@/components/image-input";
import { cn } from "@/lib/utils";
import { countWords, naValue, otherValue, type Answer, type SnapshotField } from "@/lib/survey";

type Props = {
  field: SnapshotField;
  answer: Answer;
  termsText: string;
  error?: string;
  file?: File | null;
  onChange: (answer: Answer) => void;
  onFileChange?: (file: File | null) => void;
};

const inputTypes: Partial<Record<SnapshotField["type"], string>> = {
  SHORT_TEXT: "text",
  NUMBER: "number",
  EMAIL: "email",
  PHONE: "tel",
  URL: "url",
  TIME: "time",
};

function getChoices(field: SnapshotField) {
  const choices = [...field.options];
  if (field.allowOther) {
    choices.push({ label: "Other (please specify)", value: otherValue });
  }
  if (field.allowNA) {
    choices.push({ label: "N/A", value: naValue });
  }
  return choices;
}

function FieldLabel({ field, htmlFor }: { field: SnapshotField; htmlFor?: string }) {
  return (
    <Label htmlFor={htmlFor} className="text-base leading-snug">
      {field.label}
      {field.required && (
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      )}
    </Label>
  );
}

function HelpText({ id, text }: { id: string; text: string }) {
  if (!text) {
    return null;
  }
  return (
    <p id={id} className="text-muted-foreground text-sm">
      {text}
    </p>
  );
}

function OtherInput({
  field,
  answer,
  onChange,
}: {
  field: SnapshotField;
  answer: Answer;
  onChange: (answer: Answer) => void;
}) {
  const id = `${field.key}-other`;
  return (
    <div className="flex flex-col gap-2 pl-7">
      <Label htmlFor={id}>Please specify</Label>
      <Input
        id={id}
        value={answer.other}
        onChange={(e) => onChange({ ...answer, other: e.target.value })}
        className="h-11"
      />
    </div>
  );
}

function NACheckbox({
  id,
  answer,
  onChange,
}: {
  id: string;
  answer: Answer;
  onChange: (answer: Answer) => void;
}) {
  const naId = `${id}-na`;
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Checkbox
        id={naId}
        checked={answer.value === naValue}
        onCheckedChange={(checked) => onChange({ ...answer, value: checked ? naValue : "" })}
      />
      <Label htmlFor={naId} className="font-normal">
        N/A
      </Label>
    </div>
  );
}

function FieldBody({
  field,
  answer,
  termsText,
  error,
  file = null,
  onChange,
  onFileChange,
}: Props) {
  const id = `field-${field.key}`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const isInvalid = error ? true : undefined;
  const describedBy =
    [field.helpText && helpId, error && errorId].filter(Boolean).join(" ") || undefined;

  if (field.type === "SECTION_HEADING") {
    return (
      <h2 className="border-t pt-8 text-xl font-semibold first:border-t-0 first:pt-0">
        {field.label}
      </h2>
    );
  }

  if (field.type === "TERMS") {
    const isChecked = answer.value === "yes";
    return (
      <div className="flex flex-col gap-4">
        <p className="bg-muted/50 rounded-lg border p-4 text-sm leading-relaxed whitespace-pre-line">
          {termsText}
        </p>
        <div className="flex min-h-11 items-center gap-3">
          <Checkbox
            id={id}
            checked={isChecked}
            onCheckedChange={(checked) => onChange({ ...answer, value: checked ? "yes" : "" })}
            aria-required={field.required}
            aria-invalid={isInvalid}
            aria-describedby={describedBy}
          />
          <FieldLabel field={field} htmlFor={id} />
        </div>
      </div>
    );
  }

  if (field.type === "RADIO") {
    const value = typeof answer.value === "string" ? answer.value : "";
    return (
      <fieldset className="flex flex-col gap-3" aria-describedby={describedBy}>
        <legend className="mb-1">
          <FieldLabel field={field} />
        </legend>
        <HelpText id={helpId} text={field.helpText} />
        <RadioGroup
          value={value}
          onValueChange={(next) => onChange({ ...answer, value: String(next) })}
          aria-required={field.required}
          aria-invalid={isInvalid}
        >
          {getChoices(field).map((choice) => {
            const choiceId = `${id}-${choice.value}`;
            return (
              <div key={choice.value} className="flex min-h-11 items-center gap-3">
                <RadioGroupItem id={choiceId} value={choice.value} />
                <Label htmlFor={choiceId} className="font-normal">
                  {choice.label}
                </Label>
              </div>
            );
          })}
        </RadioGroup>
        {value === otherValue && <OtherInput field={field} answer={answer} onChange={onChange} />}
      </fieldset>
    );
  }

  if (field.type === "MULTI_SELECT") {
    const selected = Array.isArray(answer.value) ? answer.value : [];

    function toggle(choice: string, checked: boolean) {
      let next = selected.filter((item) => item !== choice);
      if (checked) {
        // N/A can't be combined with other choices
        if (choice === naValue) {
          next = [naValue];
        } else {
          next = [...next.filter((item) => item !== naValue), choice];
        }
      }
      onChange({ ...answer, value: next });
    }

    return (
      <fieldset className="flex flex-col gap-3" aria-describedby={describedBy}>
        <legend className="mb-1">
          <FieldLabel field={field} />
        </legend>
        <HelpText id={helpId} text={field.helpText} />
        <div className="grid gap-x-6 sm:grid-cols-2">
          {getChoices(field).map((choice) => {
            const choiceId = `${id}-${choice.value}`;
            return (
              <div key={choice.value} className="flex min-h-11 items-center gap-3">
                <Checkbox
                  id={choiceId}
                  checked={selected.includes(choice.value)}
                  onCheckedChange={(checked) => toggle(choice.value, checked)}
                />
                <Label htmlFor={choiceId} className="font-normal">
                  {choice.label}
                </Label>
              </div>
            );
          })}
        </div>
        {selected.includes(otherValue) && (
          <OtherInput field={field} answer={answer} onChange={onChange} />
        )}
      </fieldset>
    );
  }

  if (field.type === "SELECT" || field.type === "DAY_OF_WEEK") {
    const value = typeof answer.value === "string" ? answer.value : "";
    const choices = getChoices(field);
    return (
      <div className="flex flex-col gap-2">
        <FieldLabel field={field} htmlFor={id} />
        <HelpText id={helpId} text={field.helpText} />
        <Select
          items={choices}
          value={value || null}
          onValueChange={(next) => onChange({ ...answer, value: next ?? "" })}
        >
          <SelectTrigger
            id={id}
            className="h-11 w-full sm:max-w-sm"
            aria-describedby={describedBy}
            aria-required={field.required}
            aria-invalid={isInvalid}
          >
            <SelectValue placeholder="Select an option" />
          </SelectTrigger>
          <SelectContent>
            {choices.map((choice) => (
              <SelectItem key={choice.value} value={choice.value} className="min-h-11">
                {choice.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {value === otherValue && <OtherInput field={field} answer={answer} onChange={onChange} />}
      </div>
    );
  }

  if (field.type === "IMAGE") {
    return (
      <div className="flex flex-col gap-2">
        <FieldLabel field={field} htmlFor={id} />
        <HelpText id={helpId} text={field.helpText} />
        <ImageInput
          id={id}
          file={file}
          describedBy={describedBy}
          isInvalid={isInvalid}
          onChange={(next) => onFileChange?.(next)}
        />
      </div>
    );
  }

  const isNA = answer.value === naValue;
  const text = typeof answer.value === "string" && !isNA ? answer.value : "";

  if (field.type === "LONG_TEXT") {
    const words = countWords(text);
    const isOver = field.maxWords !== null && words > field.maxWords;
    const counterId = `${id}-count`;
    return (
      <div className="flex flex-col gap-2">
        <FieldLabel field={field} htmlFor={id} />
        <HelpText id={helpId} text={field.helpText} />
        <Textarea
          id={id}
          value={text}
          disabled={isNA}
          placeholder={field.placeholder}
          onChange={(e) => onChange({ ...answer, value: e.target.value })}
          aria-describedby={[describedBy, counterId].filter(Boolean).join(" ")}
          aria-required={field.required}
          aria-invalid={isInvalid}
          className="min-h-32"
        />
        {field.maxWords !== null && (
          <p
            id={counterId}
            aria-live="polite"
            className={cn("text-muted-foreground text-sm", isOver && "text-destructive")}
          >
            {words} / {field.maxWords} words
          </p>
        )}
        {field.allowNA && <NACheckbox id={id} answer={answer} onChange={onChange} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel field={field} htmlFor={id} />
      <HelpText id={helpId} text={field.helpText} />
      <Input
        id={id}
        type={inputTypes[field.type] ?? "text"}
        value={text}
        disabled={isNA}
        placeholder={field.placeholder}
        onChange={(e) => onChange({ ...answer, value: e.target.value })}
        aria-describedby={describedBy}
        aria-required={field.required}
        aria-invalid={isInvalid}
        className="h-11 sm:max-w-md"
      />
      {field.allowNA && <NACheckbox id={id} answer={answer} onChange={onChange} />}
    </div>
  );
}

export function SurveyField(props: Props) {
  const { field, error } = props;

  if (field.type === "SECTION_HEADING") {
    return <FieldBody {...props} />;
  }

  return (
    <div id={`q-${field.key}`} className="flex flex-col gap-2">
      <FieldBody {...props} />
      {error && (
        <p id={`field-${field.key}-error`} className="text-destructive text-sm font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
