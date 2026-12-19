"use client";

import { useActionState, useState } from "react";
import type { AdminRole } from "@prisma/client";
import { inviteAdmin, type InviteState } from "@/app/admin/admins/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const initialState: InviteState = { error: "", errors: {}, sentTo: "" };

const roleItems: { label: string; value: AdminRole }[] = [
  { label: "Admin", value: "ADMIN" },
  { label: "Super admin", value: "SUPER_ADMIN" },
];

export function InviteForm() {
  const [state, formAction, isPending] = useActionState(inviteAdmin, initialState);
  const [role, setRole] = useState<AdminRole>("ADMIN");

  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col gap-4 rounded-xl border p-4 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Invite an admin</h2>
        <p className="text-muted-foreground text-sm">
          They&apos;ll get an email with a link to set their password. Super admins can also manage
          other admins.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          <Label htmlFor="invite-email">Email</Label>
          <Input
            id="invite-email"
            name="email"
            type="email"
            autoComplete="off"
            required
            defaultValue={state.values?.email ?? ""}
            aria-invalid={state.errors.email ? true : undefined}
            aria-describedby={state.errors.email ? "invite-email-error" : undefined}
            className="h-11"
          />
          {state.errors.email && (
            <p id="invite-email-error" className="text-destructive text-sm">
              {state.errors.email}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="invite-name">Name (optional)</Label>
          <Input
            id="invite-name"
            name="name"
            autoComplete="off"
            defaultValue={state.values?.name ?? ""}
            aria-invalid={state.errors.name ? true : undefined}
            className="h-11"
          />
          {state.errors.name && <p className="text-destructive text-sm">{state.errors.name}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="invite-role">Role</Label>
          <input type="hidden" name="role" value={role} />
          <Select
            items={roleItems}
            value={role}
            onValueChange={(next) => {
              if (next) {
                setRole(next);
              }
            }}
          >
            <SelectTrigger id="invite-role" className="h-11 w-full">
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
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" disabled={isPending} className="h-11 sm:w-auto">
          {isPending ? "Sending..." : "Send invite"}
        </Button>
        {state.error && (
          <p role="alert" className="text-destructive text-sm font-medium">
            {state.error}
          </p>
        )}
        {state.sentTo && (
          <p role="status" className="text-sm font-medium text-green-700">
            Invite sent to {state.sentTo}
          </p>
        )}
      </div>
    </form>
  );
}
