"use client";

import { useTransition } from "react";
import { LayoutGrid, List } from "lucide-react";
import { setView } from "@/app/actions";
import { track } from "@/lib/analytics";
import { Button } from "@/components/ui/button";

export type View = "card" | "list";

const options: { view: View; label: string; icon: typeof List }[] = [
  { view: "card", label: "Cards", icon: LayoutGrid },
  { view: "list", label: "List", icon: List },
];

export function ViewToggle({ view }: { view: View }) {
  const [isPending, startTransition] = useTransition();

  function handleChange(next: View) {
    if (next === view) {
      return;
    }
    track("view_changed", { view: next });
    startTransition(async () => {
      await setView(next);
    });
  }

  return (
    <div role="group" aria-label="View" className="flex gap-1 rounded-lg border p-1">
      {options.map((option) => {
        const Icon = option.icon;
        const isActive = option.view === view;
        return (
          <Button
            key={option.view}
            type="button"
            variant={isActive ? "secondary" : "ghost"}
            aria-pressed={isActive}
            disabled={isPending}
            onClick={() => handleChange(option.view)}
            className="h-11 min-w-11 px-3"
          >
            <Icon className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{option.label}</span>
            <span className="sr-only sm:hidden">{option.label}</span>
          </Button>
        );
      })}
    </div>
  );
}
