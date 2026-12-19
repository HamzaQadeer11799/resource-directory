import { z } from "zod";
import { CardRole, FieldType } from "@prisma/client";

export const otherValue = "__other__";
export const naValue = "__na__";

const fieldSchema = z.object({
  key: z.string(),
  type: z.enum(FieldType),
  label: z.string(),
  helpText: z.string(),
  placeholder: z.string(),
  required: z.boolean(),
  allowOther: z.boolean(),
  allowNA: z.boolean(),
  maxWords: z.number().nullable(),
  pattern: z.string().nullable(),
  patternMessage: z.string().nullable(),
  cardRole: z.enum(CardRole).nullable(),
  options: z.array(z.object({ label: z.string(), value: z.string() })),
});

const snapshotSchema = z.object({
  title: z.string(),
  introText: z.string(),
  deadlineText: z.string(),
  contactName: z.string(),
  contactEmail: z.string(),
  closingMessage: z.string(),
  termsText: z.string(),
  fields: z.array(fieldSchema),
});

export type SnapshotField = z.infer<typeof fieldSchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;

export type Answer = {
  value: string | string[];
  other: string;
};

export function parseSnapshot(data: unknown): Snapshot {
  return snapshotSchema.parse(data);
}

export function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
