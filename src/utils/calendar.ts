import { colors } from "@/constants/theme";
import type { CalendarEvent } from "@/types/calendar";

/** The subset of a Google Calendar API event we request (`fields=`). */
export interface GoogleCalendarEvent {
  id: string;
  summary?: string;
  location?: string;
  colorId?: string;
  /** "transparent" = shows as free. */
  transparency?: "opaque" | "transparent";
  /** Timed events have dateTime; all-day events only have date. */
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  attendees?: { self?: boolean; responseStatus?: string }[];
}

/** Google's event colour palette (colorId → hex). Unset = calendar default. */
const GOOGLE_EVENT_COLORS: Record<string, string> = {
  "1": "#7986CB",
  "2": "#33B679",
  "3": "#8E24AA",
  "4": "#E67C73",
  "5": "#F6BF26",
  "6": "#F4511E",
  "7": "#039BE5",
  "8": "#616161",
  "9": "#3F51B5",
  "10": "#0B8043",
  "11": "#D50000",
};

/**
 * The event happening at `now`: timed (not all-day), not marked "free",
 * not declined. If several overlap, the one ending soonest.
 */
export function pickCurrentEvent(
  items: GoogleCalendarEvent[],
  now: Date,
): CalendarEvent | null {
  const t = now.getTime();
  const candidates = items
    .filter((e) => e.start.dateTime && e.end.dateTime)
    .filter((e) => e.transparency !== "transparent")
    .filter(
      (e) => !e.attendees?.some((a) => a.self && a.responseStatus === "declined"),
    )
    .map(
      (e): CalendarEvent => ({
        id: e.id,
        title: e.summary?.trim() || "(No title)",
        start: e.start.dateTime!,
        end: e.end.dateTime!,
        color: (e.colorId && GOOGLE_EVENT_COLORS[e.colorId]) || colors.count,
        location: e.location,
      }),
    )
    .filter((e) => Date.parse(e.start) <= t && t < Date.parse(e.end))
    .sort((a, b) => Date.parse(a.end) - Date.parse(b.end));
  return candidates[0] ?? null;
}

export function hasEnded(event: CalendarEvent, now: Date): boolean {
  return Date.parse(event.end) <= now.getTime();
}

/** 0–1 through the event. */
export function eventProgress(event: CalendarEvent, now: Date): number {
  const start = Date.parse(event.start);
  const span = Date.parse(event.end) - start;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (now.getTime() - start) / span));
}

export function minutesLeft(event: CalendarEvent, now: Date): number {
  return Math.max(1, Math.ceil((Date.parse(event.end) - now.getTime()) / 60_000));
}

export function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}
