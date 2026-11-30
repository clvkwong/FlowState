import type { CalendarEvent } from "@/types/calendar";

export type CalendarNow =
  | {
      kind: "busy";
      event: CalendarEvent;
      /** 0–1 through the current event. */
      progress: number;
      minutesLeft: number;
      next?: CalendarEvent;
    }
  | { kind: "free"; next: CalendarEvent; minutesFree: number }
  | { kind: "clear" };

const ms = (iso: string) => new Date(iso).getTime();

/** What's on right now: the current event (earliest-ending if overlapping), else the next gap. */
export function getCalendarNow(events: CalendarEvent[], now: Date): CalendarNow {
  const t = now.getTime();
  const sorted = [...events].sort((a, b) => ms(a.start) - ms(b.start));
  const current = sorted
    .filter((e) => ms(e.start) <= t && t < ms(e.end))
    .sort((a, b) => ms(a.end) - ms(b.end))[0];
  const upcoming = sorted.filter((e) => ms(e.start) > t);

  if (current) {
    const span = ms(current.end) - ms(current.start);
    return {
      kind: "busy",
      event: current,
      progress: span > 0 ? (t - ms(current.start)) / span : 1,
      minutesLeft: Math.max(1, Math.ceil((ms(current.end) - t) / 60_000)),
      next: upcoming[0],
    };
  }
  if (upcoming[0]) {
    return {
      kind: "free",
      next: upcoming[0],
      minutesFree: Math.max(1, Math.ceil((ms(upcoming[0].start) - t) / 60_000)),
    };
  }
  return { kind: "clear" };
}

/** Events that haven't ended yet, soonest first. */
export function getRemainingEvents(events: CalendarEvent[], now: Date): CalendarEvent[] {
  const t = now.getTime();
  return events
    .filter((e) => ms(e.end) > t)
    .sort((a, b) => ms(a.start) - ms(b.start));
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
