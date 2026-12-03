import { StyleSheet, Text, View } from "react-native";

import {
  borderRadius,
  colors,
  spacing,
  typography,
  withOpacity,
} from "@/constants/theme";
import { formatDuration } from "@/utils/date";
import type {
  RoutineStatsSummary,
  RoutineStepStats,
} from "@/utils/routineStats";

interface RoutineStepStatsCardProps {
  stats: RoutineStatsSummary;
}

/** Average time per routine step vs. its planned time. */
export function RoutineStepStatsCard({ stats }: RoutineStepStatsCardProps) {
  const hasData = stats.averageTotalSeconds !== null;

  return (
    <View style={styles.card}>
      {hasData ? (
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>AVG RUN</Text>
          <Text style={styles.totalValue}>
            {formatDuration(stats.averageTotalSeconds ?? 0)}
          </Text>
        </View>
      ) : (
        <Text style={styles.empty}>
          Run this routine and you'll see how long each step really takes.
        </Text>
      )}
      {hasData
        ? stats.steps.map((step, index) => (
            <StepRow key={step.taskId} step={step} divider={index > 0} />
          ))
        : null}
    </View>
  );
}

function StepRow({
  step,
  divider,
}: {
  step: RoutineStepStats;
  divider: boolean;
}) {
  const avg = step.averageSeconds;
  const planned = step.plannedSeconds;
  const ratio =
    avg === null || planned <= 0 ? 0 : Math.min(avg / planned, 1);
  const delta = avg === null ? 0 : avg - planned;
  const over = delta > 0;

  const meta = [
    `Done ${step.timesDone}×`,
    step.timesSkipped > 0 ? `skipped ${step.timesSkipped}×` : null,
    avg !== null && delta !== 0
      ? `${formatDuration(Math.abs(delta))} ${over ? "over" : "under"}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View
      style={[styles.row, divider && styles.divider]}
      accessible
      accessibilityLabel={
        avg === null
          ? `${step.label}: not done yet`
          : `${step.label}: average ${formatDuration(avg)}, planned ${formatDuration(planned)}. ${meta}`
      }
    >
      <View style={styles.rowTop}>
        <Text style={styles.label} numberOfLines={1}>
          {step.label}
        </Text>
        <Text style={styles.avg}>
          {avg === null ? "—" : formatDuration(avg)}
          <Text style={styles.planned}> / {formatDuration(planned)}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${ratio * 100}%` },
            over && styles.fillOver,
          ]}
        />
      </View>
      <Text style={[styles.meta, over && styles.metaOver]}>
        {avg === null ? "Not done yet" : meta}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingBottom: 12,
  },
  totalLabel: {
    ...typography.caption,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: colors.routineLabel,
  },
  totalValue: {
    fontSize: 32,
    fontWeight: "900",
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  empty: {
    ...typography.body,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  row: {
    gap: 8,
    paddingVertical: 12,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: withOpacity(colors.textSecondary, 0.3),
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 12,
  },
  label: {
    flex: 1,
    ...typography.body,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  avg: {
    fontSize: 18,
    fontWeight: "900",
    color: colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  planned: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  track: {
    height: 8,
    borderRadius: borderRadius.pill,
    backgroundColor: withOpacity(colors.routine, 0.2),
    overflow: "hidden",
  },
  fill: {
    height: 8,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.routine,
  },
  fillOver: {
    backgroundColor: colors.routineLabel,
  },
  meta: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  metaOver: {
    color: colors.routineLabel,
  },
});
