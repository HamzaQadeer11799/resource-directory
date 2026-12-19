"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, FolderOpen, LayoutDashboard, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/survey", label: "Survey", icon: ClipboardList },
  { href: "/admin/resources", label: "Resources", icon: FolderOpen },
  { href: "/admin/admins", label: "Admins", icon: Users },
];

type Props = {
  onNavigate?: () => void;
};

export function AdminNav({ onNavigate }: Props) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="flex flex-col gap-1 p-3">
      {links.map((link) => {
        let isActive = pathname.startsWith(link.href);
        if (link.href === "/admin") {
          isActive = pathname === "/admin";
        }
        const Icon = link.icon;

        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              isActive && "bg-muted text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
