"use client";

import type { ReactNode } from "react";
import { track } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Props = {
  name: string;
  address: string;
  children: ReactNode;
};

export function ResourceDetails({ name, address, children }: Props) {
  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) {
          track("resource_details_opened", { name });
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" className="min-h-11 w-full" />}>
        Read more<span className="sr-only"> about {name}</span>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b p-4 pr-12">
          <DialogTitle className="text-lg leading-snug font-semibold">{name}</DialogTitle>
          {address && <DialogDescription>{address}</DialogDescription>}
        </DialogHeader>
        <div className="overflow-y-auto p-4">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
