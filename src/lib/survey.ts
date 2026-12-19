import { z } from "zod";
import { CardRole, FieldType, type Prisma } from "@prisma/client";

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

type SurveyWithFields = Prisma.SurveyGetPayload<{
  include: { fields: { include: { options: true } } };
}>;

// fields and options must already be sorted by order
export function buildSnapshot(survey: SurveyWithFields): Snapshot {
  return {
    title: survey.title,
    introText: survey.introText,
    deadlineText: survey.deadlineText,
    contactName: survey.contactName,
    contactEmail: survey.contactEmail,
    closingMessage: survey.closingMessage,
    termsText: survey.termsText,
    fields: survey.fields.map((field) => ({
      key: field.key,
      type: field.type,
      label: field.label,
      helpText: field.helpText,
      placeholder: field.placeholder,
      required: field.required,
      allowOther: field.allowOther,
      allowNA: field.allowNA,
      maxWords: field.maxWords,
      pattern: field.pattern,
      patternMessage: field.patternMessage,
      cardRole: field.cardRole,
      options: field.options.map((option) => ({ label: option.label, value: option.value })),
    })),
  };
}

// postgres reorders json keys, so compare after parsing both into the same shape
export function isSameSnapshot(a: unknown, b: unknown) {
  return JSON.stringify(parseSnapshot(a)) === JSON.stringify(parseSnapshot(b));
}

export const answersSchema = z.record(
  z.string(),
  z.object({
    value: z.union([z.string().max(5000), z.array(z.string().max(500)).max(100)]),
    other: z.string().max(500),
  }),
);

export function parseAnswers(data: unknown): Record<string, Answer> {
  const parsed = answersSchema.safeParse(data);
  return parsed.success ? parsed.data : {};
}

function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return value;
  }
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function formatChoice(field: SnapshotField, value: string, other: string) {
  if (value === naValue) {
    return "N/A";
  }
  if (value === otherValue) {
    return other ? `Other: ${other}` : "Other";
  }
  const option = field.options.find((item) => item.value === value);
  return option ? option.label : value;
}

// display-ready text for an answer; an empty list means it wasn't answered
export function formatAnswer(field: SnapshotField, answer: Answer | undefined): string[] {
  if (!answer) {
    return [];
  }

  if (Array.isArray(answer.value)) {
    return answer.value.map((value) => formatChoice(field, value, answer.other));
  }

  const value = answer.value.trim();
  if (!value) {
    return [];
  }
  if (value === naValue) {
    return ["N/A"];
  }
  if (field.type === "TERMS") {
    return ["Agreed"];
  }
  if (field.type === "TIME") {
    return [formatTime(value)];
  }
  if (field.options.length > 0 || value === otherValue) {
    return [formatChoice(field, value, answer.other)];
  }
  return [value];
}

export function getRoleText(snapshot: Snapshot, answers: Record<string, Answer>, role: CardRole) {
  const field = snapshot.fields.find((item) => item.cardRole === role);
  if (!field) {
    return "";
  }
  return formatAnswer(field, answers[field.key]).join(", ");
}

export function getRoleField(snapshot: Snapshot, role: CardRole) {
  return snapshot.fields.find((item) => item.cardRole === role);
}

export function getAddress(snapshot: Snapshot, answers: Record<string, Answer>) {
  const street = getRoleText(snapshot, answers, "STREET");
  const city = getRoleText(snapshot, answers, "CITY");
  const zip = getRoleText(snapshot, answers, "ZIP");

  // use the state code (IL), not the label (Illinois)
  let state = "";
  const stateField = getRoleField(snapshot, "STATE");
  const stateValue = stateField ? answers[stateField.key]?.value : undefined;
  if (typeof stateValue === "string" && stateValue !== naValue) {
    state = stateValue;
  }

  const region = [state, zip].filter(Boolean).join(" ");
  return [street, city, region].filter(Boolean).join(", ");
}

export function getCategoryNames(snapshot: Snapshot, answers: Record<string, Answer>) {
  const field = getRoleField(snapshot, "CATEGORY");
  const answer = field ? answers[field.key] : undefined;
  if (!field || !answer) {
    return [];
  }

  let values: string[] = [];
  if (Array.isArray(answer.value)) {
    values = answer.value;
  } else if (answer.value) {
    values = [answer.value];
  }

  const names: string[] = [];
  values.forEach((value) => {
    if (value === naValue) {
      return;
    }
    if (value === otherValue) {
      if (answer.other.trim()) {
        names.push(answer.other.trim());
      }
      return;
    }
    const option = field.options.find((item) => item.value === value);
    names.push(option ? option.label : value);
  });
  return Array.from(new Set(names));
}

export const maxImageSize = 2 * 1024 * 1024;
export const imageTypes = ["image/png", "image/jpeg", "image/webp"];

export function validateImage(field: SnapshotField, file: { size: number; type: string } | null) {
  if (!file) {
    return field.required ? "Please upload an image" : null;
  }
  if (!imageTypes.includes(file.type)) {
    return "Image must be PNG, JPG or WEBP";
  }
  if (file.size > maxImageSize) {
    return "Image must be 2 MB or smaller";
  }
  return null;
}

export function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidUrl(text: string) {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isAnswerable(field: SnapshotField) {
  return field.type !== "SECTION_HEADING" && field.type !== "IMAGE";
}

// admins can change answers on a resource, but not the terms agreement
export function isEditable(field: SnapshotField) {
  return isAnswerable(field) && field.type !== "TERMS";
}

export function validateAnswer(field: SnapshotField, answer: Answer | undefined): string | null {
  if (!isAnswerable(field)) {
    return null;
  }

  let value = answer?.value ?? "";
  if (!answer && field.type === "MULTI_SELECT") {
    value = [];
  }
  const other = answer?.other.trim() ?? "";

  if (field.type === "TERMS") {
    if (field.required && value !== "yes") {
      return "You must agree to the terms to continue";
    }
    return null;
  }

  const allowed = field.options.map((option) => option.value);
  if (field.allowOther) {
    allowed.push(otherValue);
  }
  if (field.allowNA) {
    allowed.push(naValue);
  }

  if (field.type === "MULTI_SELECT") {
    if (!Array.isArray(value)) {
      return "Invalid answer";
    }
    if (value.length === 0) {
      return field.required ? "Select at least one option" : null;
    }
    if (value.some((item) => !allowed.includes(item))) {
      return "Invalid option";
    }
    if (value.includes(naValue) && value.length > 1) {
      return "N/A can't be combined with other options";
    }
    if (value.includes(otherValue) && !other) {
      return "Please specify";
    }
    return null;
  }

  if (typeof value !== "string") {
    return "Invalid answer";
  }

  const text = value.trim();
  if (!text) {
    return field.required ? "This field is required" : null;
  }
  if (text === naValue) {
    return field.allowNA ? null : "Invalid answer";
  }

  if (field.type === "SELECT" || field.type === "RADIO" || field.type === "DAY_OF_WEEK") {
    if (!allowed.includes(text)) {
      return "Invalid option";
    }
    if (text === otherValue && !other) {
      return "Please specify";
    }
    return null;
  }

  if (field.type === "EMAIL" && !emailPattern.test(text)) {
    return "Enter a valid email address";
  }
  if (field.type === "URL" && !isValidUrl(text)) {
    return "Enter a valid URL, like https://example.com";
  }
  if (field.type === "NUMBER" && !Number.isFinite(Number(text))) {
    return "Enter a number";
  }
  if (field.type === "TIME" && !timePattern.test(text)) {
    return "Enter a valid time";
  }
  if (field.maxWords !== null && countWords(text) > field.maxWords) {
    return `Use ${field.maxWords} words or fewer`;
  }
  if (field.pattern && !new RegExp(field.pattern).test(text)) {
    return field.patternMessage || "Invalid format";
  }
  return null;
}

export function validateAnswers(fields: SnapshotField[], answers: Record<string, Answer>) {
  const errors: Record<string, string> = {};
  fields.forEach((field) => {
    const error = validateAnswer(field, answers[field.key]);
    if (error) {
      errors[field.key] = error;
    }
  });
  return errors;
}
