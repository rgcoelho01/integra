import { NextResponse } from "next/server";
import { createAIProvider } from "@/lib/ai/router";

export const runtime = "nodejs";

export async function GET() {
  const primaryName = process.env.AI_PROVIDER ?? "ollama";
  const fallbackName = (process.env.AI_FALLBACK_PROVIDER ?? "").trim();

  const primary = createAIProvider(primaryName);
  const primaryStatus = await primary.healthCheck();

  const fallbackStatus = fallbackName
    ? await createAIProvider(fallbackName).healthCheck()
    : null;

  return NextResponse.json({
    primary: primaryStatus,
    fallback: fallbackStatus,
  });
}
