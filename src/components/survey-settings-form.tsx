"use client";

import { useActionState } from "react";
import type { SettingsState } from "@/app/admin/survey/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Values = {
  title: string;
  introText: string;
  deadlineText: string;
  contactName: string;
  contactEmail: string;
  closingMessage: string;
  termsText: string;
};

type Props = {
  action: (prev: SettingsState, formData: FormData) => Promise<SettingsState>;
  values?: Values;
  submitLabel: string;
};

const initialState: SettingsState = { error: "", errors: {}, isSaved: false };

const inputs: {
  name: keyof Values;
  label: string;
  help: string;
  isLong?: boolean;
  type?: string;
}[] = [
  { name: "title", label: "Title", help: "Shown at the top of the public survey." },
  {
    name: "introText",
    label: "Introduction",
    help: "Explain who the survey is for and why it matters.",
    isLong: true,
  },
  { name: "deadlineText", label: "Deadline", help: "For example: Please respond by June 30." },
  { name: "contactName", label: "Contact name", help: "Who people can ask about the survey." },
  { name: "contactEmail", label: "Contact email", help: "Optional.", type: "email" },
  {
    name: "closingMessage",
    label: "Thank-you message",
    help: "Shown after someone submits the survey.",
    isLong: true,
  },
  {
    name: "termsText",
    label: "Terms and conditions",
    help: "Shown above the terms checkbox, if the survey has one.",
    isLong: true,
  },
];

export function SurveySettingsForm({ action, values, submitLabel }: Props) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      {inputs.map((input) => {
        const id = `survey-${input.name}`;
        const error = state.errors[input.name];
        const helpId = `${id}-help`;
        const errorId = `${id}-error`;
        const describedBy = error ? `${helpId} ${errorId}` : helpId;
        const props = {
          id,
          name: input.name,
          defaultValue: state.values?.[input.name] ?? values?.[input.name] ?? "",
          "aria-describedby": describedBy,
          "aria-invalid": error ? true : undefined,
        };
        return (
          <div key={input.name} className="flex flex-col gap-2">
            <Label htmlFor={id} className="text-base">
              {input.label}
              {input.name === "title" && (
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              )}
            </Label>
            <p id={helpId} className="text-muted-foreground text-sm">
              {input.help}
            </p>
            {input.isLong ? (
              <Textarea {...props} rows={4} />
            ) : (
              <Input
                {...props}
                type={input.type ?? "text"}
                required={input.name === "title"}
                className="h-11"
              />
            )}
            {error && (
              <p id={errorId} className="text-destructive text-sm">
                {error}
              </p>
            )}
          </div>
        );
      })}

      <div className="flex flex-col gap-3 border-t pt-6">
        {state.error && (
          <p role="alert" className="text-destructive text-sm font-medium">
            {state.error}
          </p>
        )}
        {state.isSaved && (
          <p role="status" className="text-sm font-medium text-green-700">
            Settings saved
          </p>
        )}
        <Button type="submit" disabled={isPending} className="h-11 w-full sm:w-auto sm:self-start">
          {isPending ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
