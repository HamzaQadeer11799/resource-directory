import { z } from "zod";
import { CardRole, FieldType } from "@prisma/client";
import { naValue, otherValue } from "@/lib/survey";

export const weekDays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const fieldTypeLabels: Record<FieldType, string> = {
  SHORT_TEXT: "Short text",
  LONG_TEXT: "Long text",
  NUMBER: "Number",
  EMAIL: "Email",
  PHONE: "Phone",
  URL: "Website",
  SELECT: "Dropdown",
  RADIO: "Single choice",
  MULTI_SELECT: "Multiple choice",
  TIME: "Time",
  DAY_OF_WEEK: "Day of week",
  IMAGE: "Image upload",
  SECTION_HEADING: "Section heading",
  TERMS: "Terms checkbox",
};

export const cardRoleLabels: Record<CardRole, string> = {
  TITLE: "Title",
  SUBTITLE: "Subtitle",
  CATEGORY: "Category badges",
  DESCRIPTION: "Description",
  STREET: "Street address",
  CITY: "City",
  STATE: "State",
  ZIP: "ZIP code",
  PHONE: "Phone",
  WEBSITE: "Website",
  START_DAY: "Opening day",
  END_DAY: "Closing day",
  START_TIME: "Opening time",
  END_TIME: "Closing time",
  TIME_ZONE: "Time zone",
  AGE_RANGE: "Ages served",
  WAIT_TIME: "Wait time",
  IMAGE: "Image",
};

const choiceTypes: FieldType[] = ["SELECT", "RADIO", "MULTI_SELECT"];
const textTypes: FieldType[] = ["SHORT_TEXT", "LONG_TEXT", "NUMBER", "EMAIL", "PHONE", "URL"];

// which question types can fill each card slot without breaking the card
export const roleTypes: Record<CardRole, FieldType[]> = {
  TITLE: ["SHORT_TEXT"],
  SUBTITLE: ["SHORT_TEXT"],
  CATEGORY: choiceTypes,
  DESCRIPTION: ["SHORT_TEXT", "LONG_TEXT", ...choiceTypes],
  STREET: ["SHORT_TEXT"],
  CITY: ["SHORT_TEXT"],
  STATE: ["SELECT", "SHORT_TEXT"],
  ZIP: ["SHORT_TEXT"],
  PHONE: ["PHONE"],
  WEBSITE: ["URL"],
  START_DAY: ["DAY_OF_WEEK"],
  END_DAY: ["DAY_OF_WEEK"],
  START_TIME: ["TIME"],
  END_TIME: ["TIME"],
  TIME_ZONE: ["SELECT"],
  AGE_RANGE: ["SHORT_TEXT", ...choiceTypes],
  WAIT_TIME: ["SHORT_TEXT", "SELECT", "RADIO"],
  IMAGE: ["IMAGE"],
};

export function hasOptions(type: FieldType) {
  return choiceTypes.includes(type);
}

export function canHaveNA(type: FieldType) {
  return type !== "SECTION_HEADING" && type !== "IMAGE" && type !== "TERMS";
}

export function canLimitWords(type: FieldType) {
  return type === "SHORT_TEXT" || type === "LONG_TEXT";
}

export function canUsePattern(type: FieldType) {
  return textTypes.includes(type);
}

export function getRoles(type: FieldType) {
  return Object.values(CardRole).filter((role) => roleTypes[role].includes(type));
}

// "Illinois | IL" keeps a separate saved value; a plain line uses the label for both
export function parseOptions(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, value] = line.split("|").map((part) => part.trim());
      return { label, value: value || label };
    });
}

export function formatOptions(options: { label: string; value: string }[]) {
  return options
    .map((option) => {
      if (option.value === option.label) {
        return option.label;
      }
      return `${option.label} | ${option.value}`;
    })
    .join("\n");
}

export function makeKey(label: string, takenKeys: string[]) {
  const words = label
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5);

  let base = words
    .map((word, index) => (index === 0 ? word : word[0].toUpperCase() + word.slice(1)))
    .join("");
  if (!base || !/^[a-z]/.test(base)) {
    base = `question${base}`;
  }
  base = base.slice(0, 40);

  let key = base;
  let count = 2;
  while (takenKeys.includes(key)) {
    key = `${base}${count}`;
    count++;
  }
  return key;
}

export const fieldInputSchema = z.object({
  type: z.enum(FieldType),
  label: z
    .string()
    .trim()
    .min(1, "Question text is required")
    .max(500, "Use 500 characters or fewer"),
  helpText: z.string().trim().max(1000, "Use 1000 characters or fewer"),
  placeholder: z.string().trim().max(200, "Use 200 characters or fewer"),
  required: z.boolean(),
  allowOther: z.boolean(),
  allowNA: z.boolean(),
  maxWords: z
    .number()
    .int("Enter a whole number")
    .min(1, "Enter at least 1")
    .max(5000, "Enter 5000 or less")
    .nullable(),
  pattern: z.string().trim().max(500, "Use 500 characters or fewer"),
  patternMessage: z.string().trim().max(200, "Use 200 characters or fewer"),
  cardRole: z.enum(CardRole).nullable(),
  options: z
    .array(
      z.object({
        label: z
          .string()
          .trim()
          .min(1, "Each option needs a label")
          .max(200, "Option labels must be 200 characters or fewer"),
        value: z.string().trim().min(1).max(200, "Option values must be 200 characters or fewer"),
      }),
    )
    .max(200, "Use 200 options or fewer"),
});

export type FieldInput = z.infer<typeof fieldInputSchema>;

function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

// checks the rules between settings and returns a cleaned copy
export function checkField(input: FieldInput) {
  const errors: Record<string, string> = {};
  const field = { ...input };

  if (!hasOptions(field.type)) {
    field.options = [];
    field.allowOther = false;
  }
  if (field.type === "DAY_OF_WEEK") {
    field.options = weekDays.map((day) => ({ label: day, value: day }));
  }
  if (!canHaveNA(field.type)) {
    field.allowNA = false;
  }
  if (!canLimitWords(field.type)) {
    field.maxWords = null;
  }
  if (!canUsePattern(field.type)) {
    field.pattern = "";
    field.patternMessage = "";
  }
  if (field.type === "SECTION_HEADING") {
    field.required = false;
    field.placeholder = "";
  }

  if (hasOptions(field.type)) {
    const values = field.options.map((option) => option.value);
    if (field.options.length === 0) {
      errors.options = "Add at least one option";
    } else if (new Set(values).size !== values.length) {
      errors.options = "Each option needs a different value";
    } else if (values.includes(otherValue) || values.includes(naValue)) {
      errors.options = "That option value is reserved";
    }
  }

  if (field.pattern) {
    try {
      new RegExp(field.pattern);
    } catch {
      errors.pattern = "This pattern isn't valid";
    }
  }

  if (field.cardRole) {
    if (!roleTypes[field.cardRole].includes(field.type)) {
      errors.cardRole = `A ${fieldTypeLabels[field.type].toLowerCase()} question can't fill the ${cardRoleLabels[field.cardRole].toLowerCase()} slot`;
    } else if (field.cardRole === "TIME_ZONE") {
      const bad = field.options.find((option) => !isTimeZone(option.value));
      if (bad) {
        errors.options = `"${bad.value}" isn't a time zone. Use values like America/New_York.`;
      }
    }
  }

  return { field, errors };
}
