"use client";

import { useState, useTransition } from "react";
import { setNotifyOnResponse } from "@/app/admin/admins/actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function NotifyToggle({ enabled }: { enabled: boolean }) {
  const [isChecked, setIsChecked] = useState(enabled);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleChange(next: boolean) {
    setIsChecked(next);
    setError("");
    startTransition(async () => {
      const res = await setNotifyOnResponse(next);
      if (!res.ok) {
        setIsChecked(!next);
        setError(res.error);
      }
    });
  }

  return (
    <section
      aria-labelledby="notify-heading"
      className="flex flex-col gap-2 rounded-xl border p-4 sm:p-6"
    >
      <h2 id="notify-heading" className="text-lg font-semibold">
        Your notifications
      </h2>
      <div className="flex min-h-11 items-center gap-3">
        <Checkbox
          id="notify-on-response"
          checked={isChecked}
          disabled={isPending}
          onCheckedChange={(checked) => handleChange(checked === true)}
        />
        <Label htmlFor="notify-on-response" className="font-normal">
          Email me when a new survey response comes in
        </Label>
      </div>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </section>
  );
}
