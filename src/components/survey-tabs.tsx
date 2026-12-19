"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/admin/survey", label: "Surveys" },
  { href: "/admin/survey/responses", label: "Responses" },
];

export function SurveyTabLinks({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Survey sections" className="flex gap-1 border-b">
      {tabs.map((tab) => {
        let isActive = pathname.startsWith(tab.href);
        if (tab.href === "/admin/survey") {
          isActive = isActive && !pathname.startsWith("/admin/survey/responses");
        }
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "text-muted-foreground hover:text-foreground -mb-px flex min-h-11 items-center border-b-2 border-transparent px-4 text-sm font-medium",
              isActive && "border-primary text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SurveyTabs() {
  const pathname = usePathname();
  return <SurveyTabLinks pathname={pathname} />;
}
