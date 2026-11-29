import { z } from "zod";
import type { ExtractedAssignment } from "@/lib/types";

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
export const MAX_TEXT_CHARS = 12_000;

export class UploadError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "UploadError";
  }
}

const extractedSchema = z.object({
  title: z.string(),
  courseCode: z.string(),
  dueDate: z.string(),
  instructions: z.string(),
  notes: z.string(),
  checklist: z.array(z.string()),
  requiredFileFormat: z.string(),
  filenamePattern: z.string(),
});

const responseSchema = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    courseCode: { type: "STRING" },
    dueDate: { type: "STRING" },
    instructions: { type: "STRING" },
    notes: { type: "STRING" },
    checklist: { type: "ARRAY", items: { type: "STRING" } },
    requiredFileFormat: { type: "STRING" },
    filenamePattern: { type: "STRING" },
  },
  required: [
    "title",
    "courseCode",
    "dueDate",
    "instructions",
    "notes",
    "checklist",
    "requiredFileFormat",
    "filenamePattern",
  ],
};

const SYSTEM_PROMPT = `You extract assignment details from a teacher's assignment sheet. Return only the JSON object defined by the provided schema.
Rules:
- Use only facts explicitly written in the document. If a field is not stated, return an empty string, or an empty array for checklist. Never guess, infer, or use general knowledge.
- title: the assignment's name or heading.
- courseCode: the course code or subject if mentioned (for example "CS 212").
- dueDate: YYYY-MM-DDTHH:mm. Use a stated time if present. If only a date is stated, use 23:59. If the year is not stated, return an empty string. Never invent a date.
- instructions: a short 1-3 sentence overview in your own words, based only on the document. Do not copy long passages.
- notes: only explicit reminders such as penalties, bonus points, tips, or submission warnings.
- checklist: short, actionable items, one per explicitly stated requirement: formatting rules, page or word count, required sections, citation style, file format, naming rules, and so on.
- requiredFileFormat: the exact file type if stated (for example ".pdf").
- filenamePattern: the exact naming rule if stated.
Return no markdown and no commentary.`;

function getGeminiConfig(): { apiKey: string; model: string } {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  if (!apiKey) {
    throw new UploadError(
      "File import is not configured. Add GEMINI_API_KEY in Vercel, then redeploy.",
      503,
    );
  }
  return { apiKey, model };
}

export function validateUpload(file: File): void {
  // file.type is intentionally ignored. Mobile/in-app browsers often report ""
  // or application/octet-stream for otherwise valid files; the extension is
  // the reliable signal on both client and server.
  const name = file.name.toLowerCase();
  const allowed =
    name.endsWith(".pdf") ||
    name.endsWith(".docx") ||
    name.endsWith(".txt");
  if (!allowed) {
    throw new UploadError("Use a PDF, Word (.docx), or .txt file. Older .doc files are not supported.");
  }
  if (file.size === 0) {
    throw new UploadError("That file is empty. Choose a different file.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadError("That file is too large. The maximum size is 3 MB.");
  }
}

export async function extractText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());

  if (name.endsWith(".pdf")) {
    // pdfjs-dist needs DOMMatrix/ImageData/Path2D polyfills on serverless.
    // pdf-parse/worker installs them and supplies a native CanvasFactory, so it
    // must be imported before pdf-parse itself.
    const { CanvasFactory } = await import("pdf-parse/worker");
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: bytes, CanvasFactory });
    try {
      const result = await parser.getText();
      return result.text ?? "";
    } finally {
      await parser.destroy();
    }
  }

  if (name.endsWith(".docx")) {
    const { default: mammoth } = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return result.value ?? "";
  }

  return new TextDecoder().decode(bytes);
}

function cleanText(text: string): string {
  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]{3,}/g, "  ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return normalized.slice(0, MAX_TEXT_CHARS);
}

function normalize(value: z.infer<typeof extractedSchema>): ExtractedAssignment {
  const dueDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value.dueDate)
    ? value.dueDate
    : "";
  const limit = (text: string, max: number) => text.trim().slice(0, max);

  return {
    title: limit(value.title, 200),
    courseCode: limit(value.courseCode, 80),
    dueDate,
    instructions: limit(value.instructions, 1000),
    notes: limit(value.notes, 600),
    checklist: Array.from(
      new Set(
        value.checklist
          .map((item) => limit(item, 200))
          .filter(Boolean),
      ),
    ).slice(0, 25),
    requiredFileFormat: limit(value.requiredFileFormat, 80),
    filenamePattern: limit(value.filenamePattern, 200),
  };
}

async function callGemini(text: string, correction?: string): Promise<ExtractedAssignment> {
  const { apiKey, model } = getGeminiConfig();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `${correction ? `${correction}\n\n` : ""}Assignment sheet text:\n${text}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema,
        },
      }),
      cache: "no-store",
    });
  } catch {
    throw new UploadError("Couldn't reach the AI service. Please try again or fill the form manually.", 502);
  }

  if (!response.ok) {
    console.error("Gemini extraction failed:", response.status);
    if (response.status === 429) {
      throw new UploadError(
        "The free AI service is busy or its daily limit was reached. Please try again later or fill the form manually.",
        503,
      );
    }
    throw new UploadError("Couldn't process the file. Please try again or fill the form manually.", 502);
  }

  let raw: string;
  try {
    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    raw = (payload.candidates?.[0]?.content?.parts ?? [])
      .map((part) => part.text ?? "")
      .join("");
  } catch {
    throw new UploadError("The AI returned an unreadable response. Please try again.", 502);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new UploadError("The AI returned a malformed response. Please try again.", 502);
  }

  const result = extractedSchema.safeParse(parsed);
  if (!result.success) {
    throw new UploadError("The AI returned an incomplete response. Please try again.", 502);
  }
  return normalize(result.data);
}

export async function extractAssignment(text: string): Promise<ExtractedAssignment> {
  const truncated = cleanText(text);
  if (truncated.length < 20) {
    throw new UploadError(
      "We couldn't find readable text in this file. If it's a scanned PDF, please fill the form manually.",
    );
  }

  try {
    return await callGemini(truncated);
  } catch (error) {
    if (
      error instanceof UploadError &&
      (error.message.includes("malformed") || error.message.includes("incomplete"))
    ) {
      return callGemini(
        truncated,
        "Your previous response was not valid JSON matching the schema. Return a corrected JSON object now.",
      );
    }
    throw error;
  }
}
