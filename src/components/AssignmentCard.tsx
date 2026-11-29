"use client";

import { Calendar, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import { Assignment } from "@/lib/types";
import { checklistProgress, cn, formatDateTime, getStatusColor, isDueSoon, isOverdue } from "@/lib/utils";

interface Props {
  assignment: Assignment;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function AssignmentCard({ assignment, selected, onSelect }: Props) {
  const progress = checklistProgress(assignment);
  const dueSoon = isDueSoon(assignment.dueDate);
  const overdue = isOverdue(assignment.dueDate) && assignment.status !== "Submitted";

  return (
    <button
      onClick={() => onSelect(assignment.id)}
      className={cn(
        "w-full min-w-0 max-w-full text-left rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500",
        selected ? "border-indigo-400 ring-1 ring-indigo-300" : "border-slate-200"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{assignment.courseCode}</span>
            <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", getStatusColor(assignment.status))}>
              {assignment.status}
            </span>
            {dueSoon && !overdue && assignment.status !== "Submitted" && (
              <span className="inline-flex items-center rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">Due Soon</span>
            )}
            {overdue && (
              <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Overdue</span>
            )}
          </div>
          <h3 className="mt-2 font-semibold text-slate-900 truncate">{assignment.title}</h3>
        </div>
        <ChevronRight className="h-5 w-5 text-slate-400 shrink-0 mt-1" />
      </div>

      <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
        <Calendar className="h-4 w-4 text-slate-400" />
        <span className={cn(overdue && "text-red-600 font-medium")}>{formatDateTime(assignment.dueDate)}</span>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
          <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Checklist progress</span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{assignment.checklist.filter(i => i.completed).length}/{assignment.checklist.length} tasks</span>
      </div>
    </button>
  );
}
