import { FRONTEND_LEVELS, WEEKLY_HOURS } from "@/lib/mentorship/schema";

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateFormatter.format(date);
}

export function levelLabel(value: string): string {
  return FRONTEND_LEVELS.find((o) => o.value === value)?.label ?? value;
}

export function hoursLabel(value: string): string {
  return WEEKLY_HOURS.find((o) => o.value === value)?.label ?? value;
}
