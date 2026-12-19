import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import * as calendarService from "@/services/calendarService";
import { storage } from "@/storage/mmkv";
import { getCalendarPersistKey } from "@/storage/persistKeys";
import type { CalendarEvent, GoogleCalendarInfo } from "@/types/calendar";
import { calendarsToQuery, hasEnded } from "@/utils/calendar";

/** Short, user-visible reason so release builds (no console) show what failed. */
function describeError(e: unknown): string {
  if (e && typeof e === "object") {
    const { code, message } = e as { code?: unknown; message?: unknown };
    if (code !== undefined) return `code ${String(code)}`;
    if (typeof message === "string") return message;
  }
  return String(e);
}

/**
 * Google Calendar connection + the event happening right now.
 *
 * Persisted: `showOnHome`, the calendar list and which calendars are chosen.
 * The Google session itself lives in the native Google Sign-In SDK and is
 * restored silently on launch (`restore`).
 */
export type CalendarStatus =
  | "unknown" // not checked yet this launch
  | "disconnected"
  | "connecting"
  | "connected";

/** Re-ask Google at most this often while nothing has changed. */
const REFRESH_MS = 5 * 60_000;

interface CalendarState {
  /** False when this build has no Google client IDs. */
  configured: boolean;
  status: CalendarStatus;
  email: string | null;
  /** False for connections made before sub-calendar support: primary calendar only. */
  canListCalendars: boolean;
  /** The user's calendars, or null until loaded (then only primary is read). */
  calendars: GoogleCalendarInfo[] | null;
  /** Chosen calendar ids, or null = the calendars turned on in Google Calendar. */
  selectedCalendarIds: string[] | null;
  showOnHome: boolean;
  currentEvent: CalendarEvent | null;
  fetchedAt: number | null;
  error: string | null;
  restore: () => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  /** Asks Google for calendar-list access on an older connection. */
  grantCalendarList: () => Promise<void>;
  /** Re-reads the calendar list from Google (Settings, after connecting). */
  loadCalendars: () => Promise<void>;
  setCalendarSelected: (calendarId: string, selected: boolean) => void;
  /** Fetches the current event if the cached answer may be stale. */
  refreshIfStale: (now?: Date) => Promise<void>;
  setShowOnHome: (show: boolean) => void;
  reset: () => void;
}

const calendarStorage = {
  getItem: () => storage.getString(getCalendarPersistKey()) ?? null,
  setItem: (_name: string, value: string) =>
    storage.set(getCalendarPersistKey(), value),
  removeItem: () => storage.remove(getCalendarPersistKey()),
};

let inFlight: Promise<void> | null = null;

export const useCalendarStore = create<CalendarState>()(
  persist(
    (set, get) => ({
      configured: calendarService.isCalendarConfigured(),
      status: "unknown",
      email: null,
      canListCalendars: false,
      calendars: null,
      selectedCalendarIds: null,
      showOnHome: true,
      currentEvent: null,
      fetchedAt: null,
      error: null,

      restore: async () => {
        if (get().status !== "unknown") return;
        if (!get().configured) {
          set({ status: "disconnected" });
          return;
        }
        try {
          const session = await calendarService.restore();
          set({
            status: session ? "connected" : "disconnected",
            email: session?.email ?? null,
            canListCalendars: session?.canListCalendars ?? false,
          });
        } catch (e) {
          console.error(e);
          set({
            status: "disconnected",
            email: null,
            error: `Google session couldn't be restored (${describeError(e)}).`,
          });
        }
      },

      connect: async () => {
        set({ status: "connecting", error: null });
        try {
          const session = await calendarService.connect();
          if (!session) {
            set({ status: "disconnected" });
            return;
          }
          set({
            status: "connected",
            email: session.email,
            canListCalendars: session.canListCalendars,
            fetchedAt: null,
          });
          await get().loadCalendars();
          await get().refreshIfStale();
        } catch (e) {
          console.error(e);
          set({
            status: "disconnected",
            error: `Couldn't connect to Google (${describeError(e)}). Try again.`,
          });
        }
      },

      disconnect: async () => {
        set({
          status: "disconnected",
          email: null,
          canListCalendars: false,
          calendars: null,
          selectedCalendarIds: null,
          currentEvent: null,
          fetchedAt: null,
          error: null,
        });
        if (!get().configured) return;
        await calendarService.disconnect().catch(console.error);
      },

      grantCalendarList: async () => {
        try {
          const granted = await calendarService.grantCalendarList();
          if (!granted) return;
          set({ canListCalendars: true, fetchedAt: null, error: null });
          await get().loadCalendars();
          await get().refreshIfStale();
        } catch (e) {
          console.error(e);
          set({ error: `Couldn't get access to your calendars (${describeError(e)}).` });
        }
      },

      loadCalendars: async () => {
        const { status, canListCalendars } = get();
        if (status !== "connected" || !canListCalendars) return;
        try {
          const calendars = await calendarService.listCalendars();
          // Drop choices for calendars that no longer exist.
          const ids = new Set(calendars.map((c) => c.id));
          const selected = get().selectedCalendarIds;
          set({
            calendars,
            selectedCalendarIds: selected ? selected.filter((id) => ids.has(id)) : null,
          });
        } catch (e) {
          console.error(e);
          set({ error: `Couldn't load your calendars (${describeError(e)}).` });
        }
      },

      setCalendarSelected: (calendarId, selected) => {
        const { calendars, selectedCalendarIds } = get();
        if (!calendars) return;
        // First change: start from what's currently shown (Google's own choice).
        const current =
          selectedCalendarIds ??
          calendars.filter((c) => c.shownInGoogle).map((c) => c.id);
        const next = selected
          ? [...new Set([...current, calendarId])]
          : current.filter((id) => id !== calendarId);
        set({ selectedCalendarIds: next });
        // Ask Google again with the new set, after any request already running.
        (async () => {
          if (inFlight) await inFlight;
          set({ fetchedAt: null });
          await get().refreshIfStale();
        })().catch(console.error);
      },

      refreshIfStale: async (now = new Date()) => {
        const { status, fetchedAt, currentEvent } = get();
        if (status !== "connected") return;
        const fresh =
          fetchedAt !== null &&
          now.getTime() - fetchedAt < REFRESH_MS &&
          !(currentEvent && hasEnded(currentEvent, now));
        if (fresh || inFlight) return;
        inFlight = (async () => {
          try {
            // First launch with list access: load the list so sub-calendars count.
            if (get().canListCalendars && !get().calendars) await get().loadCalendars();
            const { canListCalendars, calendars, selectedCalendarIds } = get();
            const event = await calendarService.fetchCurrentEvent(
              calendarsToQuery(canListCalendars ? calendars : null, selectedCalendarIds),
              now,
            );
            set({ currentEvent: event, fetchedAt: Date.now(), error: null });
          } catch (e) {
            console.error(e);
            // Keep showing nothing rather than a stale event; retry later.
            set({
              currentEvent: null,
              fetchedAt: Date.now(),
              error: `Couldn't read your calendar (${describeError(e)}).`,
            });
          } finally {
            inFlight = null;
          }
        })();
        await inFlight;
      },

      setShowOnHome: (showOnHome) => set({ showOnHome }),

      reset: () =>
        set({
          status: "unknown",
          email: null,
          canListCalendars: false,
          calendars: null,
          selectedCalendarIds: null,
          showOnHome: true,
          currentEvent: null,
          fetchedAt: null,
          error: null,
        }),
    }),
    {
      name: "flowstate-calendar",
      storage: createJSONStorage(() => calendarStorage),
      partialize: (state) => ({
        showOnHome: state.showOnHome,
        calendars: state.calendars,
        selectedCalendarIds: state.selectedCalendarIds,
      }),
    },
  ),
);

export function clearCalendarStorePersist(): void {
  storage.remove(getCalendarPersistKey());
}
