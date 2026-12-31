import { useCallback, useRef, useState } from "react";
import { Alert } from "react-native";

import { useAuthStore } from "@/stores/authStore";

/** Pull-to-refresh: re-reads habits and their history from Firestore. */
export function useRefreshHabits() {
  const refreshHabitData = useAuthStore((s) => s.refreshHabitData);
  const [refreshing, setRefreshing] = useState(false);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRefreshing(true);
    try {
      await refreshHabitData();
    } catch (e) {
      console.error(e);
      Alert.alert("Couldn't refresh", "Check your connection and try again.");
    } finally {
      inFlight.current = false;
      setRefreshing(false);
    }
  }, [refreshHabitData]);

  return { refreshing, refresh };
}
