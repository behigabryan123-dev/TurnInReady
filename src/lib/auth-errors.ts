export function formatAuthError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const lower = message.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "That email and password don't match. Try again or use Forgot password.";
  }
  if (lower.includes("user already registered") || lower.includes("already registered")) {
    return "An account with that email already exists. Sign in instead.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email first. Check your inbox for the confirmation link.";
  }
  if (lower.includes("password should be at least")) {
    return "Password must be at least 6 characters.";
  }
  if (lower.includes("unable to validate email address") || lower.includes("invalid email")) {
    return "Enter a valid email address.";
  }
  if (lower.includes("failed to fetch") || lower.includes("fetch failed") || lower.includes("network")) {
    return "Can't reach the sign-in service. Check your connection and try again.";
  }
  if (lower.includes("oauth") || lower.includes("provider")) {
    return "Google sign-in didn't complete. Please try again.";
  }
  if (lower.includes("supabase is not configured")) {
    return "Sign-in isn't configured yet. Add the Supabase environment variables and restart the app.";
  }
  return message || "Something went wrong. Please try again.";
}
