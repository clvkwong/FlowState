import { StyleSheet, Text, View } from "react-native";

import {
  borderRadius,
  colors,
  getHabitAccent,
  spacing,
  typography,
  withOpacity,
} from "@/constants/theme";
import type { CompletionSegment } from "@/utils/habitLogic";

interface CompletionSummaryProps {
  completed: number;
  total: number;
  segments: CompletionSegment[];
  /** Overrides the default encouragement line. */
  message?: string;
  /** Spoken day, e.g. "today" or "on Monday". */
  dayLabel?: string;
}

function getMessage(completed: number, total: number): string {
  const left = total - completed;
  if (left === 0) return "Everything done. Take the win.";
  if (completed === 0) return "Fresh start — go get one.";
  return "Nice momentum. Keep going.";
}

export function CompletionSummary({
  completed,
  total,
  segments,
  message,
  dayLabel = "today",
}: CompletionSummaryProps) {
  const allDone = total > 0 && completed === total;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`${completed} of ${total} habits done ${dayLabel}`}
    >
      <Text style={styles.count}>
        {completed}
        <Text style={styles.of}>/{total}</Text>
      </Text>
      <View style={styles.right}>
        <View style={styles.topRow}>
          <Text style={styles.message} numberOfLines={1}>
            {message ?? getMessage(completed, total)}
          </Text>
          <View style={[styles.badge, allDone && styles.badgeDone]}>
            <Text style={[styles.badgeText, allDone && styles.badgeTextDone]}>
              {allDone ? "PERFECT" : `${total - completed} LEFT`}
            </Text>
          </View>
        </View>
        <View style={styles.segments}>
          {segments.map((s) => (
            <View
              key={s.habitId}
              style={[
                styles.segment,
                {
                  backgroundColor: s.completed
                    ? getHabitAccent(s.type)
                    : withOpacity(colors.textSecondary, 0.18),
                },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Single row (~68px) so the habit list stays above the fold.
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    gap: 14,
  },
  count: {
    fontSize: 40,
    lineHeight: 44,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  of: {
    fontSize: 20,
    color: colors.textSecondary,
  },
  right: {
    flex: 1,
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    backgroundColor: withOpacity(colors.primary, 0.22),
  },
  badgeDone: {
    backgroundColor: colors.check,
  },
  badgeText: {
    ...typography.caption,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.1,
    color: colors.routineLabel,
  },
  badgeTextDone: {
    color: colors.background,
  },
  segments: {
    flexDirection: "row",
    gap: 5,
  },
  segment: {
    flex: 1,
    height: 10,
    borderRadius: borderRadius.pill,
  },
  message: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
  },
});
