import { useEffect } from "react";
import { AppState } from "react-native";

import { useCalendarStore } from "@/stores/calendarStore";
import type { CalendarEvent } from "@/types/calendar";
import { hasEnded } from "@/utils/calendar";

/**
 * The Google Calendar event happening at `now`, or null.
 *
 * Restores the Google session once per launch, then asks Google again when
 * the cached answer is stale (5 min, or the current event just ended) and
 * when the app returns to the foreground. No push / live listeners.
 * Pass a `now` that ticks (useNow) so it re-checks as time passes.
 */
export function useCurrentCalendarEvent(now: Date): CalendarEvent | null {
  const status = useCalendarStore((s) => s.status);
  const event = useCalendarStore((s) => s.currentEvent);
  const restore = useCalendarStore((s) => s.restore);
  const refreshIfStale = useCalendarStore((s) => s.refreshIfStale);

  useEffect(() => {
    restore().catch(console.error);
  }, [restore]);

  useEffect(() => {
    if (status === "connected") refreshIfStale(now).catch(console.error);
  }, [status, now, refreshIfStale]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshIfStale().catch(console.error);
    });
    return () => sub.remove();
  }, [refreshIfStale]);

  if (status !== "connected" || !event || hasEnded(event, now)) return null;
  return event;
}
