"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, CalendarClock, CheckCircle2, Filter, LayoutDashboard, Plus, RotateCcw, Search } from "lucide-react";
import { Assignment, SortOption, StatusFilter } from "@/lib/types";
import { loadAssignments, resetAssignments, saveAssignments } from "@/lib/storage";
import { isDueSoon } from "@/lib/utils";
import { AssignmentCard } from "@/components/AssignmentCard";
import { AssignmentWorkspace } from "@/components/AssignmentWorkspace";
import { AssignmentForm } from "@/components/AssignmentForm";

const STATUS_FILTERS: StatusFilter[] = ["All", "To Do", "In Progress", "Ready to Submit", "Submitted"];

export default function Home() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [courseFilter, setCourseFilter] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("due-asc");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const data = loadAssignments();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage after mount
    setAssignments(data);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) saveAssignments(assignments);
  }, [assignments, loaded]);

  const selected = useMemo(() => assignments.find((a) => a.id === selectedId) ?? null, [assignments, selectedId]);

  const courses = useMemo(() => {
    const unique = Array.from(new Set(assignments.map((a) => a.courseCode))).sort();
    return ["All", ...unique];
  }, [assignments]);

  const stats = useMemo(() => {
    const total = assignments.length;
    const dueSoon = assignments.filter((a) => a.status !== "Submitted" && isDueSoon(a.dueDate)).length;
    const inProgress = assignments.filter((a) => a.status === "In Progress").length;
    const readyOrSubmitted = assignments.filter((a) => a.status === "Ready to Submit" || a.status === "Submitted").length;
    return { total, dueSoon, inProgress, readyOrSubmitted };
  }, [assignments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let result = assignments.filter((a) => {
      if (statusFilter !== "All" && a.status !== statusFilter) return false;
      if (courseFilter !== "All" && a.courseCode !== courseFilter) return false;
      if (q) {
        const hay = `${a.title} ${a.courseCode} ${a.instructions} ${a.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    result = [...result].sort((a, b) => {
      if (sortBy === "due-asc") return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      if (sortBy === "due-desc") return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
      if (sortBy === "course") return a.courseCode.localeCompare(b.courseCode) || a.title.localeCompare(b.title);
      if (sortBy === "status") return a.status.localeCompare(b.status) || new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      return 0;
    });
    return result;
  }, [assignments, statusFilter, courseFilter, sortBy, query]);

  function updateAssignment(next: Assignment) {
    setAssignments((prev) => prev.map((a) => (a.id === next.id ? next : a)));
  }

  function deleteAssignment(id: string) {
    setAssignments((prev) => prev.filter((a) => a.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function createAssignment(assignment: Assignment) {
    setAssignments((prev) => [assignment, ...prev]);
    setShowNew(false);
    setSelectedId(assignment.id);
  }

  function handleReset() {
    if (confirm("Reset all assignments to the sample data? Your current changes will be replaced.")) {
      const seed = resetAssignments();
      setAssignments(seed);
      setSelectedId(null);
      setStatusFilter("All");
      setCourseFilter("All");
      setSortBy("due-asc");
      setQuery("");
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 mb-1">
                <LayoutDashboard className="h-5 w-5" />
                <span className="text-sm font-semibold tracking-wide uppercase">Student Workspace</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">TurnInReady</h1>
              <p className="text-sm text-slate-600">Assignment Workspace &amp; Pre-Flight Submission Checker</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={handleReset} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <RotateCcw className="h-4 w-4" /> Reset Sample Data
              </button>
              <button onClick={() => setShowNew(true)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm">
                <Plus className="h-4 w-4" /> New Assignment
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard icon={<BookOpen className="h-5 w-5" />} label="Total Assignments" value={stats.total} tone="slate" />
            <StatCard icon={<CalendarClock className="h-5 w-5" />} label="Due Soon" value={stats.dueSoon} tone="orange" subtitle="Next 7 days" />
            <StatCard icon={<Filter className="h-5 w-5" />} label="In Progress" value={stats.inProgress} tone="amber" />
            <StatCard icon={<CheckCircle2 className="h-5 w-5" />} label="Ready / Submitted" value={stats.readyOrSubmitted} tone="emerald" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm mb-6">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="text-sm">
              <span className="mb-1 block font-medium text-slate-700">Search</span>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2" placeholder="Title, course, notes..." value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
            </label>
            <label className="text-sm">
              <span className="mb-1 block font-medium text-slate-700">Status</span>
              <select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}>
                {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 block font-medium text-slate-700">Course / Subject</span>
              <select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
                {courses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 block font-medium text-slate-700">Sort By</span>
              <select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)}>
                <option value="due-asc">Due Date (Soonest)</option>
                <option value="due-desc">Due Date (Latest)</option>
                <option value="course">Course / Subject</option>
                <option value="status">Status</option>
              </select>
            </label>
          </div>
        </div>

        {!loaded ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">Loading assignments...</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500"><BookOpen className="h-6 w-6" /></div>
            <h2 className="text-lg font-semibold text-slate-900">No assignments found</h2>
            <p className="mt-1 text-sm text-slate-500">Try adjusting filters, or create a new assignment to get started.</p>
            <button onClick={() => setShowNew(true)} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"><Plus className="h-4 w-4" /> New Assignment</button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((assignment) => (
              <AssignmentCard key={assignment.id} assignment={assignment} selected={selectedId === assignment.id} onSelect={setSelectedId} />
            ))}
          </div>
        )}
      </main>

      {selected && (
        <AssignmentWorkspace
          assignment={selected}
          onClose={() => setSelectedId(null)}
          onUpdate={updateAssignment}
          onDelete={deleteAssignment}
        />
      )}
      {showNew && <AssignmentForm onClose={() => setShowNew(false)} onCreate={createAssignment} />}
    </div>
  );
}

function StatCard({ icon, label, value, tone, subtitle }: { icon: React.ReactNode; label: string; value: number; tone: "slate" | "orange" | "amber" | "emerald"; subtitle?: string }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    orange: "bg-orange-100 text-orange-700",
    amber: "bg-amber-100 text-amber-700",
    emerald: "bg-emerald-100 text-emerald-700",
  } as const;
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600">{label}</p>
          <p className="text-2xl font-bold text-slate-900">{value}</p>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={`rounded-lg p-2.5 ${tones[tone]}`}>{icon}</div>
      </div>
    </div>
  );
}
