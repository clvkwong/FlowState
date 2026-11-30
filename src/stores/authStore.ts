import { create } from "zustand";
import type { User } from "firebase/auth";

import * as authService from "@/services/authService";
import { hydrateUserData } from "@/services/hydrateService";
import {
  rehydrateHabitStore,
  useHabitStore,
  clearHabitStorePersist,
} from "@/stores/habitStore";
import {
  rehydrateLogStore,
  useLogStore,
  clearLogStorePersist,
} from "@/stores/logStore";
import {
  clearFocusStorePersist,
  rehydrateFocusStore,
  useFocusStore,
} from "@/stores/focusStore";
import {
  clearCalendarStorePersist,
  useCalendarStore,
} from "@/stores/calendarStore";
import {
  clearRoutineSessionStorePersist,
  rehydrateRoutineSessionStore,
  useRoutineSessionStore,
} from "./routineSessionStore";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthReady: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setAuthReady: (ready: boolean) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  hydrateFromFirestore: (userId: string) => Promise<void>;
  restoreFromMMKV: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthReady: false,
  setUser: (user) => set({ user }),
  setLoading: (isLoading) => set({ isLoading }),
  setAuthReady: (isAuthReady) => set({ isAuthReady }),
  hydrateFromFirestore: async (userId) => {
    const { habits, logs, focusSessions } = await hydrateUserData(userId);
    useHabitStore.getState().hydrateFromDB(habits);
    useLogStore.getState().hydrateFromDB(logs);
    useFocusStore.getState().hydrateFromDB(focusSessions);
  },
  restoreFromMMKV: async () => {
    await Promise.all([
      rehydrateHabitStore(),
      rehydrateLogStore(),
      rehydrateRoutineSessionStore(),
      rehydrateFocusStore(),
    ]);
  },
  signIn: async (email, password) => {
    const user = await authService.signIn(email, password);
    set({ user });
    await get().hydrateFromFirestore(user.uid);
  },
  signUp: async (email, password) => {
    const user = await authService.signUp(email, password);
    set({ user });
    useHabitStore.getState().reset();
    useLogStore.getState().reset();
    useRoutineSessionStore.getState().reset();
    useFocusStore.getState().reset();
  },
  signOut: async () => {
    const userId = get().user?.uid;
    await authService.signOut();
    // Google Calendar access belongs to this FlowState user: revoke it.
    await useCalendarStore.getState().disconnect();
    useCalendarStore.getState().reset();
    clearCalendarStorePersist();
    useHabitStore.getState().reset();
    useLogStore.getState().reset();
    useRoutineSessionStore.getState().reset();
    useFocusStore.getState().reset();
    if (userId) {
      clearHabitStorePersist();
      clearLogStorePersist();
      clearRoutineSessionStorePersist();
      clearFocusStorePersist();
    }
    set({ user: null, isAuthReady: false });
  },
}));

export function getAuthUserUid(): string | undefined {
  return useAuthStore.getState().user?.uid;
}
