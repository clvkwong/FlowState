import type { CalendarEvent } from "@/types/calendar";

/**
 * MOCK: stands in for the Google Calendar API (events.list on the user's
 * primary calendar, today only). Builds a believable day around `now` so the
 * home screen always has a current event, a free gap and something next.
 * Replace with a real fetch once Google OAuth for Calendar is wired up.
 */
export async function fetchTodayEvents(now: Date = new Date()): Promise<CalendarEvent[]> {
  // Fake network + OAuth latency so the Settings "Connecting…" state shows.
  await new Promise((resolve) => setTimeout(resolve, 700));
  return buildMockDay(now);
}

export function buildMockDay(now: Date): CalendarEvent[] {
  // Anchor on the current half hour so the mock reads naturally at any time.
  const anchor = new Date(now);
  anchor.setMinutes(now.getMinutes() < 30 ? 0 : 30, 0, 0);
  const at = (mins: number) => new Date(anchor.getTime() + mins * 60_000).toISOString();

  const day = now.toDateString();
  const events: CalendarEvent[] = [
    { id: "ev-standup", title: "Team standup", start: at(-150), end: at(-135), color: "#33B679" },
    { id: "ev-deep", title: "Deep work: Q4 roadmap", start: at(-120), end: at(-60), color: "#7986CB" },
    { id: "ev-review", title: "Design review", start: at(0), end: at(60), color: "#039BE5", location: "Room 4B" },
    { id: "ev-1on1", title: "1:1 with Sam", start: at(90), end: at(120), color: "#F4511E" },
    { id: "ev-gym", title: "Gym", start: at(210), end: at(270), color: "#33B679" },
  ];
  // Today only, like the real query would be.
  return events.filter((e) => new Date(e.start).toDateString() === day);
}
