import { Assignment, AssignmentStatus } from "./types";

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatDateTime(value: string): string {
  if (!value) return "No due date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function isDueSoon(value: string, withinDays = 7): boolean {
  if (!value) return false;
  const due = new Date(value).getTime();
  if (Number.isNaN(due)) return false;
  const now = Date.now();
  const diff = due - now;
  return diff >= 0 && diff <= withinDays * 24 * 60 * 60 * 1000;
}

export function isOverdue(value: string): boolean {
  if (!value) return false;
  const due = new Date(value).getTime();
  if (Number.isNaN(due)) return false;
  return due < Date.now();
}

export function getStatusColor(status: AssignmentStatus): string {
  switch (status) {
    case "To Do":
      return "bg-slate-100 text-slate-700 border-slate-200";
    case "In Progress":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "Ready to Submit":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "Submitted":
      return "bg-sky-100 text-sky-800 border-sky-200";
  }
}

export function getReadiness(assignment: Assignment): {
  label: "Not Ready" | "Almost Ready" | "Cleared for Submission";
  tone: "red" | "amber" | "green";
  percent: number;
} {
  const checks = assignment.preflightChecks;
  if (checks.length === 0) {
    return { label: "Not Ready", tone: "red", percent: 0 };
  }
  const checked = checks.filter((c) => c.checked).length;
  const percent = Math.round((checked / checks.length) * 100);
  if (percent === 100) return { label: "Cleared for Submission", tone: "green", percent };
  if (percent >= 60) return { label: "Almost Ready", tone: "amber", percent };
  return { label: "Not Ready", tone: "red", percent };
}

export function checklistProgress(assignment: Assignment): number {
  if (assignment.checklist.length === 0) return 0;
  const done = assignment.checklist.filter((i) => i.completed).length;
  return Math.round((done / assignment.checklist.length) * 100);
}
