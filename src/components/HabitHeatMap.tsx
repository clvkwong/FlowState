import { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  borderRadius,
  colors,
  getHabitAccent,
  typography,
  withOpacity,
} from "@/constants/theme";
import type { Habit } from "@/types/habit";
import type { HabitLog } from "@/types/log";
import { getHabitHeatMapCells, HabitHeatMapCell } from "@/utils/habitLogic";

interface HabitHeatMapProps {
  habit: Habit;
  logs: HabitLog[];
  days?: number;
  rows?: number;
}

export function HabitHeatMap({ habit, logs, days = 21 }: HabitHeatMapProps) {
  const accent = getHabitAccent(habit.type);
  const cells = getHabitHeatMapCells(habit, logs, days);
  const completedDays = cells.filter((cell) => cell.completed).length;

  const renderCell = useCallback((cell: HabitHeatMapCell) => {
    const opacity =
      cell.completion === 0 ? 0.12 : 0.18 + cell.completion * 0.72;
    const backgroundColor =
      cell.completion === 0
        ? withOpacity(colors.textSecondary, 0.14)
        : withOpacity(accent, opacity);

    return (
      <View
        key={cell.date}
        style={[
          styles.cell,
          {
            backgroundColor,
            borderColor:
              cell.completion === 0
                ? withOpacity(colors.textSecondary, 0.12)
                : withOpacity(accent, 0.18),
          },
        ]}
      />
    );
  }, []);

  // One row: strip + count at its end, so home-screen cards stay short.
  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`Last ${days} days: ${completedDays} of ${days} done`}
    >
      <View style={styles.row}>{cells.map(renderCell)}</View>
      <Text style={[styles.value, { color: accent }]}>
        {completedDays}/{days}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  row: {
    flex: 1,
    flexDirection: "row",
    gap: 3,
  },
  value: {
    ...typography.caption,
    minWidth: 34,
    textAlign: "right",
    fontWeight: "800",
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: borderRadius.sm / 3,
    borderWidth: 2,
  },
});
