"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { CloudUpload, FileText, Loader2, Plus, X } from "lucide-react";
import {
  Assignment,
  AssignmentStatus,
  ChecklistItem,
  ExtractedAssignment,
} from "@/lib/types";
import { formatAuthError } from "@/lib/auth-errors";
import { createId } from "@/lib/utils";

interface Props {
  onClose: () => void;
  onCreate: (assignment: Assignment) => Promise<void>;
}

const STATUS_OPTIONS: AssignmentStatus[] = ["To Do", "In Progress", "Ready to Submit", "Submitted"];
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".txt"];
const GENERIC_IMPORT_ERROR =
  "Something went wrong reading that file. Please try again or fill the form manually.";
const IN_APP_BROWSER = /FBAN|FBAV|Messenger|Instagram|TikTok/i;

type ImportFailure = Error & { detail?: string };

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
  const [submissionSteps, setSubmissionSteps] = useState("Verify file format and naming\nUpload to the submission portal\nConfirm submission receipt");
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [importError, setImportError] = useState("");
  const [importDetail, setImportDetail] = useState("");
  const [importing, setImporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [autoFilled, setAutoFilled] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inAppBrowser = useSyncExternalStore(
    () => () => {},
    () => IN_APP_BROWSER.test(navigator.userAgent ?? ""),
    () => false,
  );

  function reportImportError(message: string, detail: string, error?: unknown) {
    console.error("Assignment file import failed:", error ?? detail);
    setImportError(message);
    setImportDetail(detail);
  }

  async function importFile(file: File) {
    setImportError("");
    setImportDetail("");
    const name = file.name.toLowerCase();
    // Extension is the source of truth. Some mobile/in-app browsers report an
    // empty or generic MIME type for perfectly valid files.
    if (!ACCEPTED_EXTENSIONS.some((extension) => name.endsWith(extension))) {
      reportImportError(
        "Use a PDF, Word (.docx), or .txt file. Older .doc files aren't supported.",
        `ValidationError: extension must be one of ${ACCEPTED_EXTENSIONS.join(", ")}`,
      );
      return;
    }
    if (file.size === 0) {
      reportImportError("That file is empty. Choose a different file.", "ValidationError: file size is 0 bytes");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      reportImportError(
        "That file is too large. The maximum size is 3 MB.",
        `ValidationError: file size ${file.size} bytes exceeds ${MAX_UPLOAD_BYTES}`,
      );
      return;
    }

    setImporting(true);
    let responseStatus: number | null = null;
    try {
      let response: Response;
      try {
        const body = new FormData();
        body.append("file", file);
        response = await fetch("/api/assignments/extract", {
          method: "POST",
          body,
        });
        responseStatus = response.status;
      } catch (err) {
        const fetchError = err instanceof Error ? err : new Error(String(err));
        reportImportError(
          "Network error. Check your connection and try again.",
          `${fetchError.name}: ${fetchError.message} (no HTTP response)`,
          fetchError,
        );
        return;
      }

      const raw = await response.text();
      let payload: { assignment?: ExtractedAssignment; error?: string; detail?: string } = {};
      if (raw) {
        try {
          payload = JSON.parse(raw) as typeof payload;
        } catch {
          throw new Error(`The server returned an unreadable response (HTTP ${response.status}).`);
        }
      }
      if (!response.ok) {
        const failure = new Error(payload.error ?? GENERIC_IMPORT_ERROR) as ImportFailure;
        failure.detail = payload.detail;
        throw failure;
      }
      if (!payload.assignment) {
        throw new Error("We couldn't read that file. Please fill the form manually.");
      }

      const data = payload.assignment;
      setTitle(data.title);
      setCourseCode(data.courseCode);
      setDueDate(data.dueDate);
      setInstructions(data.instructions);
      setNotes(data.notes);
      setRequiredFileFormat(data.requiredFileFormat);
      setFilenamePattern(data.filenamePattern);
      setChecklist(
        data.checklist.map((text) => ({ id: createId(), text, completed: false })),
      );
      setAutoFilled(true);
      setError("");
      setImportDetail("");
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      const statusText = responseStatus === null ? "no HTTP response" : `HTTP ${responseStatus}`;
      const serverDetail = (error as ImportFailure).detail;
      const detail = `${error.name}: ${error.message}${serverDetail ? ` — ${serverDetail}` : ""} (${statusText})`;
      reportImportError(error.message || GENERIC_IMPORT_ERROR, detail, error);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void importFile(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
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
      checklist: checklist
        .map((item) => ({ ...item, text: item.text.trim() }))
        .filter((item) => item.text.length > 0),
      submissionRules: {
        requiredFileFormat: requiredFileFormat.trim() || ".pdf",
        filenamePattern: filenamePattern.trim() || "LastName_Course_Assignment",
        filenameExample: filenameExample.trim() || "Garcia_CS101_Assignment.pdf",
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
    setSaving(true);
    try {
      await onCreate(assignment);
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">New Assignment</h2>
            <p className="text-sm text-slate-500">Add an assignment to your TurnInReady workspace.</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {inAppBrowser && (
          <p className="border-b border-slate-200 bg-slate-50 px-5 py-2 text-xs text-slate-600">
            For the best experience, open this page in Safari or Chrome.
          </p>
        )}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-4 text-center transition ${dragging ? "border-amber-500 bg-amber-50" : "border-slate-300 bg-slate-50"}`}
          >
            <CloudUpload className="mx-auto h-6 w-6 text-amber-500" />
            <p className="mt-1 text-sm font-medium text-slate-800">Import from a file</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Drag & drop your teacher&apos;s assignment sheet here (PDF, Word .docx, or .txt, max 3 MB)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importFile(file);
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="mt-2 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {importing && <Loader2 className="h-4 w-4 animate-spin" />}
              {importing ? "Reading your file..." : "Upload assignment file"}
            </button>
          </div>

          {importError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <p>{importError}</p>
              {importDetail && <p className="mt-1 text-xs font-normal text-slate-500 break-words">{importDetail}</p>}
            </div>
          )}
          {autoFilled && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>Auto-filled from your file. Please double-check the details before saving.</span>
            </div>
          )}
          {error && <div role="alert" className="rounded-lg bg-red-50 text-red-700 text-sm px-3 py-2 border border-red-200">{error}</div>}

          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <label className="text-sm sm:col-span-2"><span className="mb-1 block font-medium text-slate-700">Title *</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Research Paper Draft" /></label>
            <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Course Code *</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="e.g., CS 212" /></label>
            <label className="text-sm min-w-0 max-w-full"><span className="mb-1 block font-medium text-slate-700">Due Date &amp; Time *</span><input type="datetime-local" className="w-full max-w-full min-w-0 box-border rounded-lg border border-slate-300 px-3 py-2" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
            <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Status</span><select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={status} onChange={(e) => setStatus(e.target.value as AssignmentStatus)}>{STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
            <label className="text-sm sm:col-span-2"><span className="mb-1 block font-medium text-slate-700">Instructions / Overview</span><textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[90px]" value={instructions} onChange={(e) => setInstructions(e.target.value)} /></label>
            <label className="text-sm sm:col-span-2"><span className="mb-1 block font-medium text-slate-700">Quick Notes</span><textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[70px]" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          </div>

          <div className="border-t pt-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-medium text-slate-800">Requirement Checklist</h3>
              <button
                type="button"
                onClick={() => setChecklist((prev) => [...prev, { id: createId(), text: "", completed: false }])}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
            {checklist.length === 0 ? (
              <p className="text-sm text-slate-500">No requirements yet. Upload a file or add them manually.</p>
            ) : (
              <div className="space-y-2">
                {checklist.map((item) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={(e) =>
                        setChecklist((prev) =>
                          prev.map((entry) => entry.id === item.id ? { ...entry, completed: e.target.checked } : entry),
                        )
                      }
                      className="h-4 w-4 accent-indigo-600"
                      aria-label="Requirement completed"
                    />
                    <input
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      value={item.text}
                      onChange={(e) =>
                        setChecklist((prev) =>
                          prev.map((entry) => entry.id === item.id ? { ...entry, text: e.target.value } : entry),
                        )
                      }
                      placeholder="e.g., 1,200–1,500 words, APA 7th edition"
                    />
                    <button
                      type="button"
                      onClick={() => setChecklist((prev) => prev.filter((entry) => entry.id !== item.id))}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                      aria-label="Remove requirement"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t pt-4">
            <h3 className="font-medium text-slate-800 mb-3">Submission Rules</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm"><span className="mb-1 block text-slate-600">Required File Format</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={requiredFileFormat} onChange={(e) => setRequiredFileFormat(e.target.value)} /></label>
              <label className="text-sm"><span className="mb-1 block text-slate-600">Filename Pattern</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={filenamePattern} onChange={(e) => setFilenamePattern(e.target.value)} /></label>
              <label className="text-sm sm:col-span-2"><span className="mb-1 block text-slate-600">Filename Example</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={filenameExample} onChange={(e) => setFilenameExample(e.target.value)} /></label>
              <label className="text-sm sm:col-span-2"><span className="mb-1 block text-slate-600">Submission Steps (one per line)</span><textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[80px]" value={submissionSteps} onChange={(e) => setSubmissionSteps(e.target.value)} /></label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">Cancel</button>
            <button type="submit" disabled={saving || importing} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Creating..." : "Create Assignment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
