import type { Habit } from "@/types/habit";
import type { HabitLog } from "@/types/log";

export interface RoutineStepStats {
  taskId: string;
  label: string;
  plannedSeconds: number;
  /** Mean time taken over the runs where the step was done; null if never done. */
  averageSeconds: number | null;
  /** Runs where this step was done (it has a `completedTasks` entry). */
  timesDone: number;
  /** Finished runs that left this step out (skipped, or unticked in the log editor). */
  timesSkipped: number;
}

export interface RoutineStatsSummary {
  steps: RoutineStepStats[];
  /** Finished routine logs the stats are drawn from. */
  sessionCount: number;
  /** Sum of each step's average; null if no step has been done yet. */
  averageTotalSeconds: number | null;
}

/**
 * Per-step averages for a routine, from its habit logs. Only the habit's
 * current steps are reported; history for removed steps is ignored.
 * Skipped steps never count toward an average (they aren't in
 * `completedTasks`), so a quick skip can't drag a step's time down.
 */
export function getRoutineStepStats(
  habit: Habit,
  logs: HabitLog[],
): RoutineStatsSummary {
  const habitLogs = logs.filter((l) => l.habitId === habit.id);
  const finished = habitLogs.filter((l) => l.completed);

  const steps = (habit.tasks ?? []).map((task): RoutineStepStats => {
    let total = 0;
    let timesDone = 0;
    for (const log of habitLogs) {
      const done = log.completedTasks?.find((t) => t.taskId === task.id);
      if (!done) continue;
      total += done.actualDurationSeconds;
      timesDone += 1;
    }
    const timesSkipped = finished.filter(
      (l) => !l.completedTasks?.some((t) => t.taskId === task.id),
    ).length;
    return {
      taskId: task.id,
      label: task.label,
      plannedSeconds: task.durationSeconds,
      averageSeconds: timesDone > 0 ? Math.round(total / timesDone) : null,
      timesDone,
      timesSkipped,
    };
  });

  const averaged = steps.filter((s) => s.averageSeconds !== null);
  return {
    steps,
    sessionCount: finished.length,
    averageTotalSeconds:
      averaged.length > 0
        ? averaged.reduce((sum, s) => sum + (s.averageSeconds ?? 0), 0)
        : null,
  };
}
