export type AssignmentStatus = "To Do" | "In Progress" | "Ready to Submit" | "Submitted";

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface ReferenceLink {
  id: string;
  label: string;
  url: string;
}

export interface SubmissionRules {
  requiredFileFormat: string;
  filenamePattern: string;
  filenameExample: string;
  submissionSteps: string[];
}

export interface PreflightCheckItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface Assignment {
  id: string;
  title: string;
  courseCode: string;
  dueDate: string; // ISO datetime-local string or ISO
  status: AssignmentStatus;
  instructions: string;
  notes: string;
  referenceLinks: ReferenceLink[];
  checklist: ChecklistItem[];
  submissionRules: SubmissionRules;
  preflightChecks: PreflightCheckItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ExtractedAssignment {
  title: string;
  courseCode: string;
  dueDate: string;
  instructions: string;
  notes: string;
  checklist: string[];
  requiredFileFormat: string;
  filenamePattern: string;
}

export type StatusFilter = "All" | AssignmentStatus;
export type SortOption = "due-asc" | "due-desc" | "course" | "status";
