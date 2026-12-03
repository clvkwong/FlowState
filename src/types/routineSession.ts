export interface RoutineSessionCompletedTask {
  taskId: string;
  actualDurationSeconds: number;
  /**
   * Step was skipped instead of completed. Kept in the session so the step
   * index and elapsed-time math stay right; dropped from the saved log.
   */
  skipped?: boolean;
}

export interface RoutineSession {
  habitId: string;
  startedAt: number;
  completedTasks: RoutineSessionCompletedTask[];
}
