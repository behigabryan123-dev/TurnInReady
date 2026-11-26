import { Assignment } from "./types";
import { createSeedAssignments } from "./seed";

export const STORAGE_KEY = "turninready.assignments.v1";

export function loadAssignments(): Assignment[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedAssignments();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) throw new Error("Invalid data");
    return parsed as Assignment[];
  } catch {
    const seed = createSeedAssignments();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
}

export function saveAssignments(assignments: Assignment[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
}

export function resetAssignments(): Assignment[] {
  const seed = createSeedAssignments();
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  }
  return seed;
}
