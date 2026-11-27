import { Assignment } from "./types";

export const STORAGE_KEY = "turninready.assignments.v1";

const MIGRATION_PREFIX = "turninready.migrated.";

function migrationKey(userId: string): string {
  return `${MIGRATION_PREFIX}${userId}`;
}

export function readLegacyAssignments(): Assignment[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as Assignment[]) : [];
  } catch {
    return [];
  }
}

export function hasMigrated(userId: string): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(migrationKey(userId)) === "true";
}

export function markMigrated(userId: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(migrationKey(userId), "true");
}

export function clearLegacyAssignments(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}
