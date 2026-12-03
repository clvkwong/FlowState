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
 *
 * One pass over the logs: O(logs + logged steps).
 */
export function getRoutineStepStats(
  habit: Habit,
  logs: HabitLog[],
): RoutineStatsSummary {
  const tasks = habit.tasks ?? [];
  const totals = new Map(
    tasks.map((t) => [t.id, { seconds: 0, timesDone: 0, doneOnFinished: 0 }]),
  );
  let sessionCount = 0;

  for (const log of logs) {
    if (log.habitId !== habit.id) continue;
    if (log.completed) sessionCount += 1;
    for (const done of log.completedTasks ?? []) {
      const acc = totals.get(done.taskId);
      if (!acc) continue; // step since removed from the routine
      acc.seconds += done.actualDurationSeconds;
      acc.timesDone += 1;
      if (log.completed) acc.doneOnFinished += 1;
    }
  }

  let averageTotalSeconds: number | null = null;
  const steps = tasks.map((task): RoutineStepStats => {
    const acc = totals.get(task.id)!;
    const averageSeconds =
      acc.timesDone > 0 ? Math.round(acc.seconds / acc.timesDone) : null;
    if (averageSeconds !== null) {
      averageTotalSeconds = (averageTotalSeconds ?? 0) + averageSeconds;
    }
    return {
      taskId: task.id,
      label: task.label,
      plannedSeconds: task.durationSeconds,
      averageSeconds,
      timesDone: acc.timesDone,
      // Finished runs that don't include this step.
      timesSkipped: Math.max(0, sessionCount - acc.doneOnFinished),
    };
  });

  return { steps, sessionCount, averageTotalSeconds };
}
