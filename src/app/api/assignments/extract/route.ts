import { NextResponse } from "next/server";
import {
  UploadError,
  extractAssignment,
  extractText,
  validateUpload,
} from "@/lib/server/assignment-import";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

type QuotaResult = {
  allowed: boolean;
  reason?: "rate" | "user" | "global";
  retryAfterSeconds?: number;
  remaining?: number;
};

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "You must be signed in to import a file." },
        { status: 401 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a file to import." }, { status: 400 });
    }
    validateUpload(file);

    const text = await extractText(file);
    if (text.trim().length < 20) {
      return NextResponse.json(
        {
          error:
            "We couldn't find readable text in this file. If it's a scanned PDF, please fill the form manually.",
        },
        { status: 400 },
      );
    }

    const { data: quota, error: quotaError } = await supabase.rpc(
      "consume_upload_quota",
      { p_user_id: user.id },
    );
    if (quotaError) {
      console.error("Quota check failed:", quotaError.message);
      return NextResponse.json(
        {
          error:
            "File import isn't set up yet. Ask the site owner to run the latest SQL in supabase/schema.sql.",
        },
        { status: 503 },
      );
    }

    const usage = quota as QuotaResult | null;
    if (!usage?.allowed) {
      const message =
        usage?.reason === "rate"
          ? "Too many uploads at once. Please wait a minute and try again."
          : "You've reached today's free import limit. Please try again tomorrow or fill the form manually.";
      return NextResponse.json({ error: message }, { status: 429 });
    }

    const assignment = await extractAssignment(text);
    return NextResponse.json({ assignment, remaining: usage.remaining ?? null });
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    console.error("Assignment import failed:", error);
    return NextResponse.json(
      {
        error:
          "Something went wrong reading that file. Please try again or fill the form manually.",
        detail,
      },
      { status: 500 },
    );
  }
}
