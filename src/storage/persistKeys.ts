import { storage } from "@/storage/mmkv";

export function getHabitPersistKey(): string {
  return `flowstate-habits`;
}

export function getLogPersistKey(): string {
  return `flowstate-logs`;
}

export function getFocusPersistKey(): string {
  return `flowstate-focus`;
}

export function getRoutineSessionPersistKey(): string {
  return `flowstate-routine-session`;
}

export function getCalendarPersistKey(): string {
  return `flowstate-calendar`;
}
