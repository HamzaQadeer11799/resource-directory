import type { CardRole } from "@prisma/client";
import { formatAnswer, getRoleField, type Answer, type Snapshot } from "@/lib/survey";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type Hours = {
  text: string;
  isOpen: boolean | null;
};

function getValue(snapshot: Snapshot, answers: Record<string, Answer>, role: CardRole) {
  const field = getRoleField(snapshot, role);
  const value = field ? answers[field.key]?.value : undefined;
  return typeof value === "string" ? value : "";
}

function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null;
  }
  return hours * 60 + minutes;
}

function isDayInRange(day: number, start: number, end: number) {
  if (start <= end) {
    return day >= start && day <= end;
  }
  // ranges like Friday to Monday wrap around the week
  return day >= start || day <= end;
}

function getLocalTime(timeZone: string, now: Date) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZoneName: "short",
    }).formatToParts(now);

    const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
    return {
      day: days.indexOf(part("weekday")),
      minutes: Number(part("hour")) * 60 + Number(part("minute")),
      zone: part("timeZoneName"),
    };
  } catch {
    return null;
  }
}

export function getHours(
  snapshot: Snapshot,
  answers: Record<string, Answer>,
  now: Date,
): Hours | null {
  const startDay = days.indexOf(getValue(snapshot, answers, "START_DAY"));
  const endDay = days.indexOf(getValue(snapshot, answers, "END_DAY"));
  const startTime = getValue(snapshot, answers, "START_TIME");
  const endTime = getValue(snapshot, answers, "END_TIME");
  const opens = toMinutes(startTime);
  const closes = toMinutes(endTime);

  if (startDay === -1 || endDay === -1 || opens === null || closes === null) {
    return null;
  }

  const startField = getRoleField(snapshot, "START_TIME");
  const endField = getRoleField(snapshot, "END_TIME");
  const timeText = [
    startField ? formatAnswer(startField, answers[startField.key])[0] : startTime,
    endField ? formatAnswer(endField, answers[endField.key])[0] : endTime,
  ].join(" – ");

  let dayText = days[startDay];
  if (startDay !== endDay) {
    dayText = `${days[startDay].slice(0, 3)} – ${days[endDay].slice(0, 3)}`;
  }

  const local = getLocalTime(getValue(snapshot, answers, "TIME_ZONE"), now);
  if (!local || local.day === -1) {
    return { text: `${dayText}, ${timeText}`, isOpen: null };
  }

  let isOpen = false;
  if (isDayInRange(local.day, startDay, endDay)) {
    if (opens < closes) {
      isOpen = local.minutes >= opens && local.minutes < closes;
    } else {
      // closing time past midnight
      isOpen = local.minutes >= opens || local.minutes < closes;
    }
  }

  return { text: `${dayText}, ${timeText} ${local.zone}`, isOpen };
}
