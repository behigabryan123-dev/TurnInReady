import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next") ?? "/";

  if (!tokenHash || !type || !isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/?error=${encodeURIComponent("That confirmation link is invalid or has expired.")}`);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: type as Parameters<typeof supabase.auth.verifyOtp>[0]["type"],
  });

  if (error) {
    return NextResponse.redirect(`${origin}/?error=${encodeURIComponent(error.message || "Could not confirm your email.")}`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
