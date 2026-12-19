"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";

export function TrackSearch({ query, results }: { query: string; results: number }) {
  useEffect(() => {
    track("resources_searched", { query, results });
  }, [query, results]);

  return null;
}
