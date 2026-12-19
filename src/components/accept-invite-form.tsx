"use client";

import { useActionState } from "react";
import type { AcceptState } from "@/app/invite/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  action: (prev: AcceptState, formData: FormData) => Promise<AcceptState>;
  name: string;
};

const initialState: AcceptState = { error: "", errors: {} };

const inputs = [
  { name: "name", label: "Your name", type: "text", autoComplete: "name" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
  { name: "confirm", label: "Confirm password", type: "password", autoComplete: "new-password" },
];

export function AcceptInviteForm({ action, name }: Props) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {inputs.map((input) => {
        const id = `accept-${input.name}`;
        const error = state.errors[input.name];
        return (
          <div key={input.name} className="flex flex-col gap-2">
            <Label htmlFor={id}>{input.label}</Label>
            <Input
              id={id}
              name={input.name}
              type={input.type}
              autoComplete={input.autoComplete}
              required
              defaultValue={input.name === "name" ? (state.name ?? name) : undefined}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className="h-11"
            />
            {input.name === "password" && !error && (
              <p className="text-muted-foreground text-sm">At least 8 characters.</p>
            )}
            {error && (
              <p id={`${id}-error`} className="text-destructive text-sm">
                {error}
              </p>
            )}
          </div>
        );
      })}

      {state.error && (
        <p role="alert" className="text-destructive text-sm font-medium">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending} className="h-11">
        {isPending ? "Setting up..." : "Create account"}
      </Button>
    </form>
  );
}
