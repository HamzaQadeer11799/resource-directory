import type { CardRole, FieldType } from "@prisma/client";

type Option = string | { label: string; value: string };

type SeedField = {
  key: string;
  type: FieldType;
  label: string;
  helpText?: string;
  placeholder?: string;
  required?: boolean;
  allowOther?: boolean;
  allowNA?: boolean;
  maxWords?: number;
  pattern?: string;
  patternMessage?: string;
  cardRole?: CardRole;
  options?: Option[];
};

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const states = [
  ["Alabama", "AL"],
  ["Alaska", "AK"],
  ["Arizona", "AZ"],
  ["Arkansas", "AR"],
  ["California", "CA"],
  ["Colorado", "CO"],
  ["Connecticut", "CT"],
  ["Delaware", "DE"],
  ["District of Columbia", "DC"],
  ["Florida", "FL"],
  ["Georgia", "GA"],
  ["Hawaii", "HI"],
  ["Idaho", "ID"],
  ["Illinois", "IL"],
  ["Indiana", "IN"],
  ["Iowa", "IA"],
  ["Kansas", "KS"],
  ["Kentucky", "KY"],
  ["Louisiana", "LA"],
  ["Maine", "ME"],
  ["Maryland", "MD"],
  ["Massachusetts", "MA"],
  ["Michigan", "MI"],
  ["Minnesota", "MN"],
  ["Mississippi", "MS"],
  ["Missouri", "MO"],
  ["Montana", "MT"],
  ["Nebraska", "NE"],
  ["Nevada", "NV"],
  ["New Hampshire", "NH"],
  ["New Jersey", "NJ"],
  ["New Mexico", "NM"],
  ["New York", "NY"],
  ["North Carolina", "NC"],
  ["North Dakota", "ND"],
  ["Ohio", "OH"],
  ["Oklahoma", "OK"],
  ["Oregon", "OR"],
  ["Pennsylvania", "PA"],
  ["Rhode Island", "RI"],
  ["South Carolina", "SC"],
  ["South Dakota", "SD"],
  ["Tennessee", "TN"],
  ["Texas", "TX"],
  ["Utah", "UT"],
  ["Vermont", "VT"],
  ["Virginia", "VA"],
  ["Washington", "WA"],
  ["West Virginia", "WV"],
  ["Wisconsin", "WI"],
  ["Wyoming", "WY"],
].map(([label, value]) => ({ label, value }));

const timeZones = [
  { label: "Eastern Time (ET)", value: "America/New_York" },
  { label: "Central Time (CT)", value: "America/Chicago" },
  { label: "Mountain Time (MT)", value: "America/Denver" },
  { label: "Mountain Time - Arizona (no DST)", value: "America/Phoenix" },
  { label: "Pacific Time (PT)", value: "America/Los_Angeles" },
  { label: "Alaska Time (AKT)", value: "America/Anchorage" },
  { label: "Hawaii Time (HT)", value: "Pacific/Honolulu" },
];

export const survey = {
  title: "Practice and Provider Information",
  introText:
    "We are building a directory with current information about local practices and services. " +
    "If several providers work at the same location, please ask each provider to complete their own survey.",
  deadlineText: "Please submit your survey by January 31, 2027.",
  contactName: "Jordan Lee",
  contactEmail: "directory@example.com",
  closingMessage:
    "Thank you for your submission! Our team will review it, and it will appear in the directory once approved.",
  termsText:
    "By submitting this survey, you confirm that you are authorized to provide this information and that it is " +
    "accurate to the best of your knowledge. The directory owner may review, verify, edit or exclude any information " +
    "submitted. Submitting this survey does not guarantee publication in the directory.",
};

export const fields: SeedField[] = [
  { key: "sectionPractice", type: "SECTION_HEADING", label: "Practice and Provider Information" },
  {
    key: "practiceName",
    type: "SHORT_TEXT",
    label: "Practice Name",
    required: true,
    cardRole: "TITLE",
  },
  {
    key: "providerName",
    type: "SHORT_TEXT",
    label: "Provider Name",
    required: true,
    cardRole: "SUBTITLE",
  },
  {
    key: "providerGender",
    type: "RADIO",
    label: "Provider Gender",
    helpText: "For individual providers only.",
    required: true,
    allowOther: true,
    options: [
      "Female",
      "Male",
      "Prefer not to say",
      "N/A, Facility or organization (not an individual provider)",
    ],
  },
  {
    key: "category",
    type: "MULTI_SELECT",
    label: "Practice/Provider Category",
    helpText: "Select all that apply.",
    required: true,
    cardRole: "CATEGORY",
    options: [
      "Urgent Care",
      "Primary Care",
      "Specialists",
      "Behavioral Health & Substance Use",
      "Aging & Senior Services",
    ],
  },
  {
    key: "specialty",
    type: "MULTI_SELECT",
    label: "Specialty",
    helpText: "Select all that apply.",
    allowOther: true,
    cardRole: "DESCRIPTION",
    options: [
      "Allergy and Immunology",
      "Cardiology (Heart)",
      "Dermatology (Skin)",
      "Endocrinology (Diabetes and Hormones)",
      "Gastroenterology (Digestive Health)",
      "General Surgery",
      "Hematology (Blood Disorders)",
      "Infectious Disease",
      "Nephrology (Kidneys)",
      "Neurology",
      "OB/GYN (Obstetrics and Gynecology)",
      "Oncology (Cancer)",
      "Ophthalmology (Eye Care)",
      "Orthopedics (Bones and Joints)",
      "Otolaryngology / ENT (Ear, Nose and Throat)",
      "Pain Management",
      "Physical Medicine and Rehabilitation",
      "Pulmonology (Lungs)",
      "Rheumatology",
      "Sleep Medicine",
      "Sports Medicine",
      "Urology",
    ],
  },
  {
    key: "streetAddress",
    type: "SHORT_TEXT",
    label: "Street Address",
    required: true,
    cardRole: "STREET",
  },
  { key: "city", type: "SHORT_TEXT", label: "City", required: true, cardRole: "CITY" },
  {
    key: "state",
    type: "SELECT",
    label: "State",
    required: true,
    cardRole: "STATE",
    options: states,
  },
  {
    key: "zipCode",
    type: "SHORT_TEXT",
    label: "ZIP Code",
    placeholder: "12345",
    required: true,
    cardRole: "ZIP",
    // 5 digits, optional +4
    pattern: "^\\d{5}(-\\d{4})?$",
    patternMessage: "Enter a valid ZIP code, like 12345 or 12345-6789",
  },
  {
    key: "phone",
    type: "PHONE",
    label: "Main Phone Number",
    placeholder: "(555) 123-4567",
    required: true,
    cardRole: "PHONE",
    // US number: (555) 123-4567, 555-123-4567, 5551234567
    pattern: "^\\(?\\d{3}\\)?[-.\\s]?\\d{3}[-.\\s]?\\d{4}$",
    patternMessage: "Enter a valid phone number, like (555) 123-4567",
  },
  {
    key: "website",
    type: "URL",
    label: "Website",
    placeholder: "https://example.com",
    required: true,
    allowNA: true,
    cardRole: "WEBSITE",
  },
  {
    key: "startDay",
    type: "DAY_OF_WEEK",
    label: "Office Hours Start Day",
    required: true,
    cardRole: "START_DAY",
    options: days,
  },
  {
    key: "endDay",
    type: "DAY_OF_WEEK",
    label: "Office Hours End Day",
    required: true,
    cardRole: "END_DAY",
    options: days,
  },
  {
    key: "startTime",
    type: "TIME",
    label: "Office Hours Start Time",
    required: true,
    cardRole: "START_TIME",
  },
  {
    key: "endTime",
    type: "TIME",
    label: "Office Hours End Time",
    required: true,
    cardRole: "END_TIME",
  },
  {
    key: "timeZone",
    type: "SELECT",
    label: "Time Zone",
    required: true,
    cardRole: "TIME_ZONE",
    options: timeZones,
  },
  {
    key: "ageRange",
    type: "MULTI_SELECT",
    label: "Age/Age Range of Patients Served",
    required: true,
    allowOther: true,
    allowNA: true,
    cardRole: "AGE_RANGE",
    options: [
      "Children Under 5",
      "Children 5+",
      "Adolescents",
      "Adults",
      "Older Adults",
      "All Ages",
    ],
  },
  {
    key: "image",
    type: "IMAGE",
    label: "Image",
    helpText: "PNG, JPG or WEBP, up to 2 MB. A default image is used if you skip this.",
    cardRole: "IMAGE",
  },

  { key: "sectionAppointments", type: "SECTION_HEADING", label: "New Patients and Appointments" },
  {
    key: "acceptingNewPatients",
    type: "SELECT",
    label: "Are you currently accepting new patients?",
    required: true,
    options: ["Yes", "No", "Unsure"],
  },
  {
    key: "newPatientAvailability",
    type: "SELECT",
    label: "What is your typical availability for a new-patient appointment?",
    required: true,
    allowNA: true,
    options: ["Same week", "1 to 2 weeks", "2 to 4 weeks", "More than 1 month"],
  },
  {
    key: "sameDayAppointments",
    type: "SELECT",
    label: "Do you offer same-day appointments for established patients?",
    required: true,
    options: ["Yes", "No", "Sometimes"],
  },
  {
    key: "onlineScheduling",
    type: "SELECT",
    label: "Do you offer online appointment scheduling?",
    required: true,
    options: ["Yes", "No"],
  },
  {
    key: "waitTime",
    type: "SELECT",
    label: "Average Waiting Time",
    cardRole: "WAIT_TIME",
    options: ["Under 15 minutes", "15 to 30 minutes", "30 to 60 minutes", "Over 60 minutes"],
  },

  { key: "sectionInsurance", type: "SECTION_HEADING", label: "Insurance" },
  {
    key: "insurance",
    type: "MULTI_SELECT",
    label: "Which insurance plans do you accept?",
    helpText: "Select all that apply.",
    required: true,
    allowOther: true,
    allowNA: true,
    options: [
      "Aetna",
      "Blue Cross Blue Shield",
      "CareFirst BlueCross BlueShield",
      "Cigna",
      "Humana",
      "Kaiser Permanente",
      "Medicare",
      "Medicaid",
      "UnitedHealthcare",
      "TRICARE",
    ],
  },

  { key: "sectionLanguages", type: "SECTION_HEADING", label: "Languages" },
  {
    key: "languages",
    type: "MULTI_SELECT",
    label: "Which languages are available to patients at your practice?",
    helpText: "Select all that apply.",
    required: true,
    allowOther: true,
    allowNA: true,
    options: ["English", "Spanish", "Korean", "Chinese", "French"],
  },

  { key: "sectionServices", type: "SECTION_HEADING", label: "Services and Capabilities" },
  {
    key: "services",
    type: "MULTI_SELECT",
    label: "Which services or capabilities are available through your practice?",
    helpText: "Select all that apply.",
    required: true,
    allowOther: true,
    allowNA: true,
    options: [
      "Women's Health",
      "Men's Health",
      "Chronic Disease Management",
      "X-ray on site",
      "Laboratory on site",
      "Geriatrics",
      "Pediatrics",
      "Adolescents",
      "Medicare Annual Wellness Visits",
      "Preventive Screenings",
      "Telehealth",
      "Care Coordination",
    ],
  },

  { key: "sectionAdditional", type: "SECTION_HEADING", label: "Additional Information" },
  {
    key: "additionalInfo",
    type: "LONG_TEXT",
    label:
      "Is there anything else about your practice, providers, or services that you would like us to know?",
    required: true,
    allowNA: true,
    maxWords: 250,
    cardRole: "DESCRIPTION",
  },

  { key: "sectionTerms", type: "SECTION_HEADING", label: "Terms and Conditions" },
  {
    key: "terms",
    type: "TERMS",
    label: "I acknowledge and agree to the terms and conditions above.",
    required: true,
  },
];
