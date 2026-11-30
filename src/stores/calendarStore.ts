import { create } from "zustand";

import * as calendarService from "@/services/calendarService";
import type { CalendarEvent } from "@/types/calendar";

/**
 * MOCK Google Calendar connection. Not persisted and not synced to Firestore:
 * it exists to prototype the "Now" card on Home. Defaults to connected; there
 * is no connect UI yet.
 */
interface CalendarState {
  connected: boolean;
  events: CalendarEvent[];
  connect: () => Promise<void>;
  disconnect: () => void;
  refresh: () => Promise<void>;
}

export const useCalendarStore = create<CalendarState>((set, get) => ({
  connected: true,
  events: calendarService.buildMockDay(new Date()),
  connect: async () => {
    const events = await calendarService.fetchTodayEvents();
    set({ connected: true, events });
  },
  disconnect: () => set({ connected: false, events: [] }),
  refresh: async () => {
    if (!get().connected) return;
    set({ events: await calendarService.fetchTodayEvents() });
  },
}));
