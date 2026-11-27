"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, GraduationCap, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { formatAuthError } from "@/lib/auth-errors";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "sign-in" | "sign-up" | "reset";

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    const message = new URLSearchParams(window.location.search).get("error");
    if (message) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read auth error from the redirect URL once
      setError(message);
    }
  }, []);

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
    setInfo("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!email.trim() || (mode !== "reset" && !password)) {
      setError("Enter your email" + (mode === "reset" ? "." : " and password."));
      return;
    }

    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const origin = window.location.origin;

      if (mode === "sign-in") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
      } else if (mode === "sign-up") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${origin}/auth/confirm`,
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setInfo("Account created. Check your email to confirm your address, then sign in.");
          setMode("sign-in");
        }
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${origin}/auth/reset-password`,
        });
        if (resetError) throw resetError;
        setInfo("Password reset link sent. Check your email and follow the link to choose a new password.");
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      setError(formatAuthError(err));
      setBusy(false);
    }
  }

  const title = mode === "sign-in" ? "Welcome back" : mode === "sign-up" ? "Create your account" : "Reset your password";
  const subtitle = mode === "sign-in"
    ? "Sign in to open your private assignment workspace."
    : mode === "sign-up"
      ? "Start with a clean workspace that follows you to every device."
      : "We'll email you a link to set a new password.";
  const submitLabel = mode === "sign-in" ? "Sign in" : mode === "sign-up" ? "Create account" : "Send reset link";

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl grid lg:grid-cols-2">
        <section className="hidden lg:flex flex-col justify-between bg-slate-900 p-10 text-white">
          <div>
            <div className="flex items-center gap-2 text-amber-400">
              <GraduationCap className="h-7 w-7" />
              <span className="text-sm font-semibold uppercase tracking-[0.2em]">TurnInReady</span>
            </div>
            <h2 className="mt-12 text-4xl font-bold leading-tight">Every assignment, ready before it&apos;s due.</h2>
            <p className="mt-4 text-slate-300">Track requirements, run pre-flight checks, and keep your work organized in one private workspace.</p>
          </div>
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-white/5 p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <p className="text-sm text-slate-200">Your assignments are private to your account and protected by database security rules.</p>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-white/5 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <p className="text-sm text-slate-200">Your checklist and progress sync across your phone, laptop, and browser.</p>
            </div>
          </div>
        </section>

        <section className="p-6 sm:p-10">
          <div className="mb-7">
            <div className="flex items-center gap-2 text-indigo-600 lg:hidden">
              <GraduationCap className="h-6 w-6" />
              <span className="text-sm font-semibold uppercase tracking-wide">TurnInReady</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{title}</h1>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          </div>

          {error && (
            <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div role="status" className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">G</span>
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-slate-400">
            <span className="h-px flex-1 bg-slate-200" /> or use email <span className="h-px flex-1 bg-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "sign-up" && (
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-slate-700">Full name (optional)</span>
                <input
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  autoComplete="name"
                />
              </label>
            )}
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Email</span>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
            </label>
            {mode !== "reset" && (
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-slate-700">Password</span>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                  />
                </div>
              </label>
            )}

            {mode === "sign-in" && (
              <div className="text-right">
                <button type="button" onClick={() => switchMode("reset")} className="text-sm font-medium text-indigo-600 hover:underline">
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              {busy ? "Please wait..." : submitLabel}
            </button>
          </form>

          <div className="mt-6 space-y-2 text-center text-sm">
            {mode === "sign-in" && (
              <p className="text-slate-600">
                New to TurnInReady?{" "}
                <button type="button" onClick={() => switchMode("sign-up")} className="font-medium text-indigo-600 hover:underline">
                  Create an account
                </button>
              </p>
            )}
            {mode !== "sign-in" && (
              <button type="button" onClick={() => switchMode("sign-in")} className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline">
                <ArrowLeft className="h-4 w-4" /> Back to sign in
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
