"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LocateFixed } from "lucide-react";
import { track } from "@/lib/analytics";
import { Button } from "@/components/ui/button";

export function LocationButton({ hasLocation }: { hasLocation: boolean }) {
  const router = useRouter();
  const [isLocating, setIsLocating] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleClick() {
    if (!navigator.geolocation) {
      setError("Your browser doesn't support location");
      return;
    }

    setError("");
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const search = new URLSearchParams(window.location.search);
        // about 100 m of precision is enough for distance and keeps the exact spot out of the URL
        search.set("lat", position.coords.latitude.toFixed(3));
        search.set("lng", position.coords.longitude.toFixed(3));
        search.set("sort", "near");
        track("location_used", {});
        search.delete("page");
        startTransition(() => {
          router.push(`/?${search.toString()}`);
        });
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setError(
            "Location access was blocked. Allow it in your browser settings to see distances.",
          );
        } else {
          setError("Couldn't get your location. Please try again.");
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  }

  const isBusy = isLocating || isPending;
  let label = "My location";
  if (isBusy) {
    label = "Locating...";
  } else if (hasLocation) {
    label = "Update location";
  }

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        variant="outline"
        onClick={handleClick}
        disabled={isBusy}
        className="h-11"
      >
        <LocateFixed className="size-4" aria-hidden="true" />
        {label}
      </Button>
      {error && (
        <p role="alert" className="text-destructive max-w-xs text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
