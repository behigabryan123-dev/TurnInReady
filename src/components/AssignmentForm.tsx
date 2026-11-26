"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Assignment, AssignmentStatus } from "@/lib/types";
import { createId } from "@/lib/utils";

interface Props {
  onClose: () => void;
  onCreate: (assignment: Assignment) => void;
}

const STATUS_OPTIONS: AssignmentStatus[] = ["To Do", "In Progress", "Ready to Submit", "Submitted"];

export function AssignmentForm({ onClose, onCreate }: Props) {
  const [title, setTitle] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<AssignmentStatus>("To Do");
  const [instructions, setInstructions] = useState("");
  const [notes, setNotes] = useState("");
  const [requiredFileFormat, setRequiredFileFormat] = useState(".pdf");
  const [filenamePattern, setFilenamePattern] = useState("LastName_Course_Assignment.pdf");
  const [filenameExample, setFilenameExample] = useState("Garcia_CS101_Assignment.pdf");
  const [submissionPortal, setSubmissionPortal] = useState("");
  const [submissionSteps, setSubmissionSteps] = useState("Verify file format and naming\nUpload to the submission portal\nConfirm submission receipt");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !courseCode.trim() || !dueDate) {
      setError("Title, course code, and due date are required.");
      return;
    }
    const now = new Date().toISOString();
    const assignment: Assignment = {
      id: createId(),
      title: title.trim(),
      courseCode: courseCode.trim(),
      dueDate,
      status,
      instructions: instructions.trim(),
      notes: notes.trim(),
      referenceLinks: [],
      checklist: [],
      submissionRules: {
        requiredFileFormat: requiredFileFormat.trim() || ".pdf",
        filenamePattern: filenamePattern.trim() || "LastName_Course_Assignment",
        filenameExample: filenameExample.trim() || "Garcia_CS101_Assignment.pdf",
        submissionPortal: submissionPortal.trim() || "Course portal",
        submissionSteps: submissionSteps.split("\n").map((s) => s.trim()).filter(Boolean),
      },
      preflightChecks: [
        { id: createId(), text: "All required sections are included", checked: false },
        { id: createId(), text: "File is in the correct format", checked: false },
        { id: createId(), text: "Filename matches the naming convention", checked: false },
        { id: createId(), text: "Submission portal and instructions verified", checked: false },
      ],
      createdAt: now,
      updatedAt: now,
    };
    onCreate(assignment);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">New Assignment</h2>
            <p className="text-sm text-slate-500">Add an assignment to your TurnInReady workspace.</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="rounded-lg bg-red-50 text-red-700 text-sm px-3 py-2 border border-red-200">{error}</div>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm sm:col-span-2"><span className="mb-1 block font-medium text-slate-700">Title *</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Research Paper Draft" /></label>
            <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Course Code *</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="e.g., CS 212" /></label>
            <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Due Date & Time *</span><input type="datetime-local" className="w-full rounded-lg border border-slate-300 px-3 py-2" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
            <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Status</span><select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={status} onChange={(e) => setStatus(e.target.value as AssignmentStatus)}>{STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
            <label className="text-sm sm:col-span-2"><span className="mb-1 block font-medium text-slate-700">Instructions / Overview</span><textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[90px]" value={instructions} onChange={(e) => setInstructions(e.target.value)} /></label>
            <label className="text-sm sm:col-span-2"><span className="mb-1 block font-medium text-slate-700">Quick Notes</span><textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[70px]" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          </div>
          <div className="border-t pt-4">
            <h3 className="font-medium text-slate-800 mb-3">Submission Rules</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm"><span className="mb-1 block text-slate-600">Required File Format</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={requiredFileFormat} onChange={(e) => setRequiredFileFormat(e.target.value)} /></label>
              <label className="text-sm"><span className="mb-1 block text-slate-600">Submission Portal</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={submissionPortal} onChange={(e) => setSubmissionPortal(e.target.value)} placeholder="Canvas > Course > Assignment" /></label>
              <label className="text-sm"><span className="mb-1 block text-slate-600">Filename Pattern</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={filenamePattern} onChange={(e) => setFilenamePattern(e.target.value)} /></label>
              <label className="text-sm"><span className="mb-1 block text-slate-600">Filename Example</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={filenameExample} onChange={(e) => setFilenameExample(e.target.value)} /></label>
              <label className="text-sm sm:col-span-2"><span className="mb-1 block text-slate-600">Submission Steps (one per line)</span><textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[80px]" value={submissionSteps} onChange={(e) => setSubmissionSteps(e.target.value)} /></label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">Create Assignment</button>
          </div>
        </form>
      </div>
    </div>
  );
}
