import type { RoutineTask } from "@/types/habit";
import type { CompletedRoutineTask } from "@/types/log";
import type {
  RoutineSession,
  RoutineSessionCompletedTask,
} from "@/types/routineSession";

export interface RoutineSessionProgress {
  currTaskIndex: number;
  currTaskCountdown: number;
}

export function createRoutineSession(
  habitId: string,
  startedAt = Date.now(),
): RoutineSession {
  return {
    habitId,
    startedAt,
    completedTasks: [],
  };
}

function getElapsedTimeSeconds(startedAt: number, now = Date.now()) {
  return Math.floor((now - startedAt) / 1000);
}

function getElapsedTimeOnCurrTask(session: RoutineSession, now = Date.now()) {
  const timeElapsedSeconds = getElapsedTimeSeconds(session.startedAt, now);
  const timeOnCompletedTasks = session.completedTasks.reduce(
    (sum, task) => sum + task.actualDurationSeconds,
    0,
  );
  return timeElapsedSeconds - timeOnCompletedTasks;
}

export function getRoutineSessionProgress(
  session: RoutineSession | null,
  habitTasks: RoutineTask[],
): RoutineSessionProgress | null {
  if (!session || habitTasks.length === 0) {
    return null;
  }

  const currTaskIndex = session.completedTasks.length;
  if (currTaskIndex >= habitTasks.length) {
    return null;
  }

  const timeElapsedOnCurrTask = getElapsedTimeOnCurrTask(session);

  return {
    currTaskIndex,
    currTaskCountdown:
      habitTasks[currTaskIndex].durationSeconds - timeElapsedOnCurrTask,
  };
}

function getCompletedStepDuration(session: RoutineSession): number {
  return getElapsedTimeOnCurrTask(session);
}

export function getCompletedTask(
  session: RoutineSession,
  taskId: string,
  options: { skipped?: boolean } = {},
): RoutineSessionCompletedTask {
  return {
    taskId,
    actualDurationSeconds: getCompletedStepDuration(session),
    ...(options.skipped ? { skipped: true } : {}),
  };
}

/** Indexes (in routine order) of the steps skipped so far this session. */
export function getSkippedTaskIndexes(session: RoutineSession | null): number[] {
  if (!session) return [];
  return session.completedTasks.flatMap((t, i) => (t.skipped ? [i] : []));
}

/**
 * Steps to save on the habit log: only the ones actually done. Skipped steps
 * are left out, so `completedTasks` keeps meaning "steps completed" (history,
 * the log editor and step stats all read it that way).
 */
export function getLoggableCompletedTasks(
  session: RoutineSession,
): CompletedRoutineTask[] {
  return session.completedTasks
    .filter((t) => !t.skipped)
    .map(({ taskId, actualDurationSeconds }) => ({
      taskId,
      actualDurationSeconds,
    }));
}

export function appendTaskToActiveSession(
  session: RoutineSession,
  completedTask: RoutineSessionCompletedTask,
): RoutineSession {
  return {
    ...session,
    completedTasks: [...session.completedTasks, completedTask],
  };
}
