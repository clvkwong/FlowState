import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import * as calendarService from "@/services/calendarService";
import { storage } from "@/storage/mmkv";
import { getCalendarPersistKey } from "@/storage/persistKeys";
import type { CalendarEvent } from "@/types/calendar";
import { hasEnded } from "@/utils/calendar";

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
 * Only `showOnHome` is persisted. The Google session itself lives in the
 * native Google Sign-In SDK and is restored silently on launch (`restore`).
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
  showOnHome: boolean;
  currentEvent: CalendarEvent | null;
  fetchedAt: number | null;
  error: string | null;
  restore: () => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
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
          const email = await calendarService.restore();
          set({ status: email ? "connected" : "disconnected", email });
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
          const email = await calendarService.connect();
          if (!email) {
            set({ status: "disconnected" });
            return;
          }
          set({ status: "connected", email, fetchedAt: null });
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
          currentEvent: null,
          fetchedAt: null,
          error: null,
        });
        if (!get().configured) return;
        await calendarService.disconnect().catch(console.error);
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
            const event = await calendarService.fetchCurrentEvent(now);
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
          showOnHome: true,
          currentEvent: null,
          fetchedAt: null,
          error: null,
        }),
    }),
    {
      name: "flowstate-calendar",
      storage: createJSONStorage(() => calendarStorage),
      partialize: (state) => ({ showOnHome: state.showOnHome }),
    },
  ),
);

export function clearCalendarStorePersist(): void {
  storage.remove(getCalendarPersistKey());
}
