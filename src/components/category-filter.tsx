"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Props = {
  categories: { id: string; name: string; count: number }[];
  value: string;
};

export function CategoryFilter({ categories, value }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const items = [
    { label: "All categories", value: "all" },
    ...categories.map((category) => ({
      label: `${category.name} (${category.count})`,
      value: category.id,
    })),
  ];

  function handleChange(next: string | null) {
    const search = new URLSearchParams(window.location.search);
    if (next && next !== "all") {
      search.set("category", next);
    } else {
      search.delete("category");
    }
    search.delete("page");
    const query = search.toString();
    startTransition(() => {
      router.push(query ? `/admin/resources?${query}` : "/admin/resources");
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="category-filter" className="sr-only">
        Filter by category
      </label>
      <Select items={items} value={value || "all"} onValueChange={handleChange}>
        <SelectTrigger id="category-filter" className="h-11 w-full sm:w-64" aria-busy={isPending}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} className="min-h-11">
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
