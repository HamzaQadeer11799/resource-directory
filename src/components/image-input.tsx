"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { imageTypes } from "@/lib/survey";

type Props = {
  id: string;
  file: File | null;
  describedBy?: string;
  isInvalid?: boolean;
  onChange: (file: File | null) => void;
};

export function ImageInput({ id, file, describedBy, isInvalid, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const next = e.target.files?.[0] ?? null;
    onChange(next);

    if (next && imageTypes.includes(next.type)) {
      setPreview(URL.createObjectURL(next));
    } else {
      setPreview("");
    }
  }

  function handleRemove() {
    onChange(null);
    setPreview("");
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={imageTypes.join(",")}
        onChange={handleChange}
        aria-describedby={describedBy}
        aria-invalid={isInvalid}
        className="border-input file:bg-muted min-h-11 w-full rounded-lg border px-2 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:px-3 file:py-1.5 file:text-sm file:font-medium sm:max-w-md"
      />
      {file && preview && (
        <div className="flex flex-wrap items-end gap-3">
          <Image
            src={preview}
            alt="Selected image preview"
            width={160}
            height={120}
            unoptimized
            className="h-28 w-40 rounded-lg border object-cover"
          />
          <Button type="button" variant="outline" className="h-11" onClick={handleRemove}>
            Remove
          </Button>
        </div>
      )}
    </div>
  );
}
