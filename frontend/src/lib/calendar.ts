import { BRAND_CONFIG } from "@/constants/brand";

export interface CalendarEventInput {
  title: string;
  start: Date | string;
  durationMinutes?: number;
  details?: string | null;
  location?: string | null;
}

function toUtcCompactIso(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(value?: string | null): string {
  if (!value) return "";
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function buildGoogleCalendarUrl(input: CalendarEventInput): string {
  const startDate =
    input.start instanceof Date ? input.start : new Date(input.start);
  const durationMs = (input.durationMinutes ?? 60) * 60 * 1000;
  const endDate = new Date(startDate.getTime() + durationMs);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates: `${toUtcCompactIso(startDate)}/${toUtcCompactIso(endDate)}`,
  });

  if (input.details?.trim()) {
    params.set("details", input.details.trim());
  }
  if (input.location?.trim()) {
    params.set("location", input.location.trim());
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsFile(
  input: CalendarEventInput,
  filename = "interview-viecngon.ics",
): void {
  const startDate =
    input.start instanceof Date ? input.start : new Date(input.start);
  const durationMs = (input.durationMinutes ?? 60) * 60 * 1000;
  const endDate = new Date(startDate.getTime() + durationMs);
  const nowStamp = toUtcCompactIso(new Date());

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ViecNgon//Candidate Portal//VI",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${nowStamp}-${Math.random().toString(36).slice(2, 10)}@${BRAND_CONFIG.domain}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${toUtcCompactIso(startDate)}`,
    `DTEND:${toUtcCompactIso(endDate)}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
    ...(input.details
      ? [`DESCRIPTION:${escapeIcsText(input.details)}`]
      : []),
    ...(input.location
      ? [`LOCATION:${escapeIcsText(input.location)}`]
      : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
