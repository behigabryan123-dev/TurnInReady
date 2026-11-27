"use client";

import { CheckCircle2, FileCheck2, ListChecks, Plus, Sparkles } from "lucide-react";

export function WelcomeEmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 sm:p-8">
      <div className="mx-auto max-w-3xl text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700"><Sparkles className="h-6 w-6" /></div>
        <h2 className="text-xl font-semibold text-slate-900">Your workspace is ready</h2>
        <p className="mt-1 text-sm text-slate-600">Add your first assignment and TurnInReady will help you break it down before it&apos;s due.</p>
        <button onClick={onCreate} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          <Plus className="h-4 w-4" /> Create your first assignment
        </button>
      </div>

      <div className="mt-8 grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-slate-800"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 text-xs font-bold">1</span><Plus className="h-4 w-4 text-amber-600" /><span className="font-semibold">Add the basics</span></div>
          <p className="mt-2 text-sm text-slate-600">Example: title “Research Paper Draft”, course “ENG 101”, due date next Friday.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-slate-800"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 text-xs font-bold">2</span><ListChecks className="h-4 w-4 text-amber-600" /><span className="font-semibold">List requirements</span></div>
          <p className="mt-2 text-sm text-slate-600">Try: “Read the rubric”, “Find 3 sources”, “Write a draft”, and “Proofread”.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-slate-800"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 text-xs font-bold">3</span><FileCheck2 className="h-4 w-4 text-amber-600" /><span className="font-semibold">Run pre-flight</span></div>
          <p className="mt-2 text-sm text-slate-600">Check file format, filename, and submission steps, then mark it ready to submit.</p>
        </div>
      </div>
      <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500"><CheckCircle2 className="h-3.5 w-3.5" /> Everything you save is private to your account and syncs across devices.</p>
    </div>
  );
}
