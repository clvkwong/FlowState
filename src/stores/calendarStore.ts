import { create } from "zustand";

import * as calendarService from "@/services/calendarService";
import type { CalendarEvent } from "@/types/calendar";

/**
 * MOCK Google Calendar connection. Not persisted and not synced to Firestore:
 * it exists to prototype the integration. Managed from the Settings screen;
 * Home only reads it to show the "Now" card.
 */
interface CalendarState {
  connected: boolean;
  /** Settings toggle: show the current event on the Home screen. */
  showOnHome: boolean;
  events: CalendarEvent[];
  connect: () => Promise<void>;
  disconnect: () => void;
  setShowOnHome: (show: boolean) => void;
  refresh: () => Promise<void>;
}

export const useCalendarStore = create<CalendarState>((set, get) => ({
  connected: true,
  showOnHome: true,
  events: calendarService.buildMockDay(new Date()),
  connect: async () => {
    const events = await calendarService.fetchTodayEvents();
    set({ connected: true, events });
  },
  disconnect: () => set({ connected: false, events: [] }),
  setShowOnHome: (showOnHome) => set({ showOnHome }),
  refresh: async () => {
    if (!get().connected) return;
    set({ events: await calendarService.fetchTodayEvents() });
  },
}));
