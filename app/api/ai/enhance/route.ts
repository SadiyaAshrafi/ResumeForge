import { NextResponse } from "next/server";
import {
  enhanceRequestSchema,
  enhanceResponseSchema,
  runLocalImpactAmplifier,
} from "@/lib/ai-review";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = enhanceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter at least a few words to enhance." },
      { status: 400 }
    );
  }

  const { text, context } = parsed.data;
  const userProvidedKey = request.headers.get("x-gemini-api-key")?.trim();
  const apiKey = userProvidedKey || process.env.GEMINI_API_KEY?.trim();

  if (!apiKey || apiKey === "YOUR_SERVER_SIDE_GEMINI_API_KEY") {
    return NextResponse.json({
      variations: runLocalImpactAmplifier(text, context),
      engine: "local-smart",
    });
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const prompt = [
    "You are an expert resume writer and career coach. Rewrite the provided resume bullet or summary to be impactful, action-oriented, and quantified.",
    "Rules:",
    "1. Start with a strong action verb (e.g., Engineered, Spearheaded, Optimized).",
    "2. Include placeholders like [X]% or [Y] if metrics are missing.",
    "3. Do NOT invent fake companies or technologies not implied by the context.",
    "4. Provide exactly 3 distinct variations under JSON keys: leadership, technical, business.",
    "5. Keep each variation concise (under 2 lines).",
    "",
    context ? `Role/Section Context: ${context}` : "",
    `Original Text: ${text}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.4,
          },
        }),
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return NextResponse.json({
        variations: runLocalImpactAmplifier(text, context),
        engine: "local-smart",
      });
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    if (!raw) {
      return NextResponse.json({
        variations: runLocalImpactAmplifier(text, context),
        engine: "local-smart",
      });
    }

    const cleanedJson = raw
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
    const parsedJson = JSON.parse(cleanedJson) as Record<string, unknown>;
    const normalized = enhanceResponseSchema.safeParse({
      variations: parsedJson.variations ?? parsedJson,
      engine: "gemini",
    });

    if (!normalized.success) {
      return NextResponse.json({
        variations: runLocalImpactAmplifier(text, context),
        engine: "local-smart",
      });
    }

    return NextResponse.json(normalized.data);
  } catch {
    return NextResponse.json({
      variations: runLocalImpactAmplifier(text, context),
      engine: "local-smart",
    });
  }
}
