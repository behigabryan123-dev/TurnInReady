"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  ClipboardCopy,
  ExternalLink,
  FileCheck2,
  Link2,
  ListChecks,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Assignment, AssignmentStatus, ChecklistItem } from "@/lib/types";
import { checklistProgress, cn, createId, formatDateTime, getReadiness, getStatusColor } from "@/lib/utils";

interface Props {
  assignment: Assignment;
  onClose: () => void;
  onUpdate: (assignment: Assignment) => void;
  onDelete: (id: string) => void;
}

type Tab = "workspace" | "preflight";

const STATUS_OPTIONS: AssignmentStatus[] = ["To Do", "In Progress", "Ready to Submit", "Submitted"];

export function AssignmentWorkspace({ assignment, onClose, onUpdate, onDelete }: Props) {
  const [tab, setTab] = useState<Tab>("workspace");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Assignment>(assignment);
  const [newChecklistText, setNewChecklistText] = useState("");
  const [newLink, setNewLink] = useState({ label: "", url: "" });
  const [lastName, setLastName] = useState("");
  const [course, setCourse] = useState(assignment.courseCode.replace(/\s+/g, ""));
  const [assignmentPart, setAssignmentPart] = useState(assignment.title.replace(/[^a-zA-Z0-9]+/g, "").slice(0, 24) || "Assignment");
  const [copied, setCopied] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState<AssignmentStatus | null>(null);

  // Sync draft when assignment changes externally
  const [prevId, setPrevId] = useState(assignment.id);
  if (prevId !== assignment.id) {
    setPrevId(assignment.id);
    setDraft(assignment);
    setEditing(false);
    setTab("workspace");
    setCourse(assignment.courseCode.replace(/\s+/g, ""));
    setAssignmentPart(assignment.title.replace(/[^a-zA-Z0-9]+/g, "").slice(0, 24) || "Assignment");
  }

  const current = editing ? draft : assignment;
  const progress = checklistProgress(current);
  const readiness = getReadiness(current);
  const preflightTotal = current.preflightChecks.length;
  const preflightRemaining = current.preflightChecks.filter((c) => !c.checked);
  const preflightDone = preflightTotal - preflightRemaining.length;

  const filenamePreview = useMemo(() => {
    const ln = lastName.trim() || "LastName";
    const c = course.trim() || "COURSE";
    const a = assignmentPart.trim() || "Assignment";
    const ext = inferExtension(current.submissionRules.requiredFileFormat);
    return `${ln}_${c}_${a}${ext}`;
  }, [lastName, course, assignmentPart, current.submissionRules.requiredFileFormat]);

  function mutate(fn: (a: Assignment) => Assignment) {
    if (editing) {
      setDraft((d) => fn(d));
    } else {
      onUpdate(fn({ ...assignment, updatedAt: new Date().toISOString() }));
    }
  }

  function saveEdits() {
    onUpdate({ ...draft, updatedAt: new Date().toISOString() });
    setEditing(false);
  }

  function startEdit() {
    setDraft({ ...assignment, referenceLinks: assignment.referenceLinks.map(l => ({ ...l })), checklist: assignment.checklist.map(c => ({ ...c })), submissionRules: { ...assignment.submissionRules, submissionSteps: [...assignment.submissionRules.submissionSteps] }, preflightChecks: assignment.preflightChecks.map(p => ({ ...p })) });
    setEditing(true);
  }

  function toggleChecklist(itemId: string) {
    mutate((a) => ({ ...a, checklist: a.checklist.map((i) => (i.id === itemId ? { ...i, completed: !i.completed } : i)) }));
  }

  function addChecklistItem() {
    const text = newChecklistText.trim();
    if (!text) return;
    mutate((a) => ({ ...a, checklist: [...a.checklist, { id: createId(), text, completed: false }] }));
    setNewChecklistText("");
  }

  function deleteChecklistItem(itemId: string) {
    mutate((a) => ({ ...a, checklist: a.checklist.filter((i) => i.id !== itemId) }));
  }

  function editChecklistItem(itemId: string, text: string) {
    mutate((a) => ({ ...a, checklist: a.checklist.map((i) => (i.id === itemId ? { ...i, text } : i)) }));
  }

  function togglePreflight(itemId: string) {
    mutate((a) => ({ ...a, preflightChecks: a.preflightChecks.map((i) => (i.id === itemId ? { ...i, checked: !i.checked } : i)) }));
  }

  function addReferenceLink() {
    const label = newLink.label.trim();
    const url = newLink.url.trim();
    if (!label || !url) return;
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    mutate((a) => ({ ...a, referenceLinks: [...a.referenceLinks, { id: createId(), label, url: normalized }] }));
    setNewLink({ label: "", url: "" });
  }

  function deleteReferenceLink(id: string) {
    mutate((a) => ({ ...a, referenceLinks: a.referenceLinks.filter((l) => l.id !== id) }));
  }

  async function copyFilename() {
    try {
      await navigator.clipboard.writeText(filenamePreview);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  function requestStatusChange(status: AssignmentStatus) {
    const keyChecksUnchecked = current.preflightChecks.some((c) => !c.checked);
    if ((status === "Ready to Submit" || status === "Submitted") && keyChecksUnchecked) {
      setConfirmStatus(status);
      return;
    }
    mutate((a) => ({ ...a, status }));
  }

  function confirmStatusChange() {
    if (confirmStatus) mutate((a) => ({ ...a, status: confirmStatus }));
    setConfirmStatus(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="h-full w-full max-w-4xl bg-slate-50 shadow-2xl overflow-y-auto">
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{current.courseCode}</span>
                <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-xs font-medium", getStatusColor(current.status))}>{current.status}</span>
              </div>
              <h2 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 break-words">{current.title}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Calendar className="h-4 w-4" /> Due {formatDateTime(current.dueDate)}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!editing ? (
                <button onClick={startEdit} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  <Pencil className="h-4 w-4" /> <span className="hidden sm:inline">Edit</span>
                </button>
              ) : (
                <button onClick={saveEdits} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                  <Save className="h-4 w-4" /> Save
                </button>
              )}
              <button onClick={() => { if (confirm(`Delete "${assignment.title}"? This cannot be undone.`)) onDelete(assignment.id); }} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                <Trash2 className="h-4 w-4" /> <span className="hidden sm:inline">Delete</span>
              </button>
              <button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close workspace">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={() => setTab("workspace")} className={cn("rounded-lg px-3 py-2 text-sm font-medium", tab === "workspace" ? "bg-indigo-100 text-indigo-700" : "text-slate-600 hover:bg-slate-100")}>
              <span className="inline-flex items-center gap-1.5"><ListChecks className="h-4 w-4" /> Workspace</span>
            </button>
            <button onClick={() => setTab("preflight")} className={cn("rounded-lg px-3 py-2 text-sm font-medium", tab === "preflight" ? "bg-indigo-100 text-indigo-700" : "text-slate-600 hover:bg-slate-100")}>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> Pre-Flight Check</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {tab === "workspace" ? (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-slate-900">Assignment Details</h3>
                  {editing && <span className="text-xs text-indigo-600 font-medium">Editing mode</span>}
                </div>
                {editing ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-sm sm:col-span-2">
                      <span className="mb-1 block font-medium text-slate-700">Title</span>
                      <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
                    </label>
                    <label className="text-sm">
                      <span className="mb-1 block font-medium text-slate-700">Course Code</span>
                      <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={draft.courseCode} onChange={(e) => setDraft({ ...draft, courseCode: e.target.value })} />
                    </label>
                    <label className="text-sm">
                      <span className="mb-1 block font-medium text-slate-700">Due Date & Time</span>
                      <input type="datetime-local" className="w-full rounded-lg border border-slate-300 px-3 py-2" value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} />
                    </label>
                    <label className="text-sm">
                      <span className="mb-1 block font-medium text-slate-700">Status</span>
                      <select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as AssignmentStatus })}>
                        {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </label>
                    <label className="text-sm sm:col-span-2">
                      <span className="mb-1 block font-medium text-slate-700">Instructions / Overview</span>
                      <textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[110px]" value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} />
                    </label>
                    <label className="text-sm sm:col-span-2">
                      <span className="mb-1 block font-medium text-slate-700">Quick Notes</span>
                      <textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[80px]" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
                    </label>
                    <div className="sm:col-span-2 border-t pt-4">
                      <h4 className="font-medium text-slate-800 mb-3">Submission Rules</h4>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-sm"><span className="mb-1 block text-slate-600">Required File Format</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={draft.submissionRules.requiredFileFormat} onChange={(e) => setDraft({ ...draft, submissionRules: { ...draft.submissionRules, requiredFileFormat: e.target.value } })} /></label>
                        <label className="text-sm"><span className="mb-1 block text-slate-600">Filename Pattern</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={draft.submissionRules.filenamePattern} onChange={(e) => setDraft({ ...draft, submissionRules: { ...draft.submissionRules, filenamePattern: e.target.value } })} /></label>
                        <label className="text-sm"><span className="mb-1 block text-slate-600">Filename Example</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={draft.submissionRules.filenameExample} onChange={(e) => setDraft({ ...draft, submissionRules: { ...draft.submissionRules, filenameExample: e.target.value } })} /></label>
                        <label className="text-sm"><span className="mb-1 block text-slate-600">Submission Portal / Notes</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={draft.submissionRules.submissionPortal} onChange={(e) => setDraft({ ...draft, submissionRules: { ...draft.submissionRules, submissionPortal: e.target.value } })} /></label>
                        <label className="text-sm sm:col-span-2"><span className="mb-1 block text-slate-600">Submission Steps (one per line)</span><textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[90px]" value={draft.submissionRules.submissionSteps.join("\n")} onChange={(e) => setDraft({ ...draft, submissionRules: { ...draft.submissionRules, submissionSteps: e.target.value.split("\n").map(s => s.trim()).filter(Boolean) } })} /></label>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 text-sm">
                    <div>
                      <h4 className="font-medium text-slate-700 mb-1">Instructions / Overview</h4>
                      <p className="text-slate-600 whitespace-pre-wrap">{current.instructions || "No instructions added."}</p>
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-700 mb-1">Quick Notes</h4>
                      <p className="text-slate-600 whitespace-pre-wrap">{current.notes || "No notes yet."}</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 pt-2">
                      <div className="rounded-lg bg-slate-50 p-3"><div className="text-slate-500 text-xs uppercase tracking-wide">File Format</div><div className="font-medium text-slate-800">{current.submissionRules.requiredFileFormat}</div></div>
                      <div className="rounded-lg bg-slate-50 p-3"><div className="text-slate-500 text-xs uppercase tracking-wide">Filename Pattern</div><div className="font-medium text-slate-800 break-all">{current.submissionRules.filenamePattern}</div></div>
                      <div className="rounded-lg bg-slate-50 p-3 sm:col-span-2"><div className="text-slate-500 text-xs uppercase tracking-wide">Submission Portal</div><div className="font-medium text-slate-800">{current.submissionRules.submissionPortal}</div></div>
                    </div>
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2"><ListChecks className="h-5 w-5 text-indigo-600" /> Requirement Checklist</h3>
                  <span className="text-sm text-slate-500">{progress}% complete</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden mb-4">
                  <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="space-y-2">
                  {current.checklist.map((item) => (
                    <ChecklistRow key={item.id} item={item} onToggle={() => toggleChecklist(item.id)} onDelete={() => deleteChecklistItem(item.id)} onEdit={(text) => editChecklistItem(item.id, text)} />
                  ))}
                  {current.checklist.length === 0 && <p className="text-sm text-slate-500 py-2">No checklist items yet. Add your first requirement below.</p>}
                </div>
                <div className="mt-4 flex gap-2">
                  <input className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Add a checklist item..." value={newChecklistText} onChange={(e) => setNewChecklistText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChecklistItem(); } }} />
                  <button onClick={addChecklistItem} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"><Plus className="h-4 w-4" /> Add</button>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4"><Link2 className="h-5 w-5 text-indigo-600" /> Reference Links</h3>
                <div className="space-y-2">
                  {current.referenceLinks.map((link) => (
                    <div key={link.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                      <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 text-sm text-indigo-700 hover:underline inline-flex items-center gap-1.5">
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{link.label}</span>
                      </a>
                      <button onClick={() => deleteReferenceLink(link.id)} className="p-1 text-slate-400 hover:text-red-600" aria-label={`Delete link ${link.label}`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ))}
                  {current.referenceLinks.length === 0 && <p className="text-sm text-slate-500">No reference links yet.</p>}
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input className="rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Label" value={newLink.label} onChange={(e) => setNewLink({ ...newLink, label: e.target.value })} />
                  <input className="rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="https://..." value={newLink.url} onChange={(e) => setNewLink({ ...newLink, url: e.target.value })} />
                  <button onClick={addReferenceLink} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"><Plus className="h-4 w-4" /> Add Link</button>
                </div>
              </section>
            </>
          ) : (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-indigo-600" /> Pre-Flight Submission Gate</h3>
                    <p className="text-sm text-slate-500">Verify submission requirements before turning in your work.</p>
                  </div>
                  <ReadinessBadge label={readiness.label} tone={readiness.tone} />
                </div>
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-slate-500 mb-1"><span>Readiness: {preflightDone} of {preflightTotal} checks done</span><span>{readiness.percent}%</span></div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className={cn("h-full rounded-full transition-all", readiness.tone === "green" ? "bg-emerald-500" : readiness.tone === "amber" ? "bg-amber-500" : "bg-red-500")} style={{ width: `${readiness.percent}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Every check counts equally. Below 60% is Not Ready, 60% to 99% is Almost Ready, and 100% is Cleared for Submission.</p>
                  {preflightRemaining.length > 0 && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Still to do ({preflightRemaining.length}): {preflightRemaining.map((c) => c.text).join("; ")}</p>
                  )}
                </div>
                <div className="space-y-2">
                  {current.preflightChecks.map((item) => (
                    <label key={item.id} className={cn("flex items-start gap-3 rounded-lg border px-3 py-2.5 cursor-pointer", item.checked ? "border-slate-200 hover:bg-slate-50" : "border-amber-300 bg-amber-50/60 hover:bg-amber-50")}>
                      <input type="checkbox" checked={item.checked} onChange={() => togglePreflight(item.id)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                      <span className={cn("text-sm", item.checked ? "text-slate-500 line-through" : "text-slate-800")}>{item.text}</span>
                    </label>
                  ))}
                  {current.preflightChecks.length === 0 && <p className="text-sm text-slate-500">No pre-flight checks configured.</p>}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-1"><FileCheck2 className="h-5 w-5 text-indigo-600" /> Filename Builder / Tester</h3>
                <p className="text-sm text-slate-500 mb-4">Build a filename that matches your submission convention and copy it in one click.</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-sm"><span className="mb-1 block text-slate-600">Last Name</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Garcia" /></label>
                  <label className="text-sm"><span className="mb-1 block text-slate-600">Course</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={course} onChange={(e) => setCourse(e.target.value)} placeholder="CS212" /></label>
                  <label className="text-sm"><span className="mb-1 block text-slate-600">Assignment / Part</span><input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={assignmentPart} onChange={(e) => setAssignmentPart(e.target.value)} placeholder="EverydayActivity" /></label>
                </div>
                <div className="mt-4 rounded-lg bg-slate-900 text-slate-100 p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wide text-slate-400">Preview</div>
                    <div className="font-mono text-sm break-all">{filenamePreview}</div>
                    <div className="text-xs text-slate-400 mt-1">Expected pattern: {current.submissionRules.filenamePattern} (e.g., {current.submissionRules.filenameExample})</div>
                  </div>
                  <button onClick={copyFilename} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-2 text-sm font-medium shrink-0">
                    {copied ? <Check className="h-4 w-4" /> : <ClipboardCopy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Submission Status</h3>
                <p className="text-sm text-slate-500 mb-4">Update status when you&apos;re ready. You&apos;ll get a warning if any pre-flight checks are still unchecked.</p>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((s) => (
                    <button key={s} onClick={() => requestStatusChange(s)} className={cn("rounded-lg px-3 py-2 text-sm font-medium border transition", current.status === s ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50")}>
                      {s}
                    </button>
                  ))}
                </div>
                <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                  <div><span className="font-medium text-slate-700">Portal:</span> {current.submissionRules.submissionPortal}</div>
                  <div className="mt-2"><span className="font-medium text-slate-700">Steps:</span></div>
                  <ol className="list-decimal list-inside mt-1 space-y-1">
                    {current.submissionRules.submissionSteps.map((step, i) => <li key={i}>{step}</li>)}
                  </ol>
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      {confirmStatus && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3 text-amber-600 mb-3">
              <AlertTriangle className="h-6 w-6" />
              <h4 className="text-lg font-semibold text-slate-900">Pre-flight checks incomplete</h4>
            </div>
            <p className="text-sm text-slate-600 mb-3">{preflightRemaining.length} of {preflightTotal} pre-flight checks are still unchecked. Are you sure you want to mark this assignment as <span className="font-medium">&quot;{confirmStatus}&quot;</span>?</p>
            <ul className="mb-5 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {preflightRemaining.map((c) => (<li key={c.id}>{c.text}</li>))}
            </ul>
            <div className="flex justify-end gap-2">
              <button onClick={() => setConfirmStatus(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={confirmStatusChange} className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700">Mark Anyway</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChecklistRow({ item, onToggle, onDelete, onEdit }: { item: ChecklistItem; onToggle: () => void; onDelete: () => void; onEdit: (text: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.text);
  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
      <input type="checkbox" checked={item.completed} onChange={onToggle} className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
      {editing ? (
        <input className="flex-1 rounded border border-slate-300 px-2 py-1 text-sm" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { onEdit(text.trim() || item.text); setEditing(false); } if (e.key === "Escape") { setText(item.text); setEditing(false); } }} autoFocus />
      ) : (
        <span className={cn("flex-1 text-sm", item.completed ? "text-slate-500 line-through" : "text-slate-800")}>{item.text}</span>
      )}
      {editing ? (
        <button onClick={() => { onEdit(text.trim() || item.text); setEditing(false); }} className="p-1 text-emerald-600 hover:text-emerald-700" aria-label="Save"><Check className="h-4 w-4" /></button>
      ) : (
        <button onClick={() => { setText(item.text); setEditing(true); }} className="p-1 text-slate-400 hover:text-indigo-600" aria-label="Edit item"><Pencil className="h-4 w-4" /></button>
      )}
      <button onClick={onDelete} className="p-1 text-slate-400 hover:text-red-600" aria-label="Delete item"><Trash2 className="h-4 w-4" /></button>
    </div>
  );
}

function ReadinessBadge({ label, tone }: { label: string; tone: "red" | "amber" | "green" }) {
  const styles = {
    red: "bg-red-100 text-red-700 border-red-200",
    amber: "bg-amber-100 text-amber-800 border-amber-200",
    green: "bg-emerald-100 text-emerald-800 border-emerald-200",
  } as const;
  return <span className={cn("inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium", styles[tone])}>{label}</span>;
}

function inferExtension(format: string): string {
  const f = format.toLowerCase();
  if (f.includes(".py")) return ".py";
  if (f.includes(".pdf") && f.includes("docx")) return ".pdf";
  if (f.includes(".pdf")) return ".pdf";
  if (f.includes(".docx")) return ".docx";
  if (f.includes(".zip")) return ".zip";
  const m = f.match(/\.[a-z0-9]+/);
  return m ? m[0] : "";
}
