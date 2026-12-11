import type { AIProvider, AIStreamResult, ChatTurn } from "./types";
import { OllamaProvider } from "./providers/ollama";
import { OpenAICompatibleProvider } from "./providers/openai-compatible";
import { GeminiProvider } from "./providers/gemini";

export function createAIProvider(kind: string): AIProvider {
  switch (kind.toLowerCase()) {
    case "gemini":
      return new GeminiProvider();
    case "openai-compatible":
      return new OpenAICompatibleProvider();
    case "ollama":
    default:
      return new OllamaProvider();
  }
}

export async function streamWithFallback(
  messages: ChatTurn[],
  options?: {
    primary?: AIProvider;
    fallback?: AIProvider | null;
    timeoutMs?: number;
  }
): Promise<AIStreamResult & { usedFallback: boolean }> {
  const primary =
    options?.primary ?? createAIProvider(process.env.AI_PROVIDER ?? "ollama");
  const fallbackName = (process.env.AI_FALLBACK_PROVIDER ?? "").trim();
  const fallback =
    options?.fallback !== undefined
      ? options.fallback
      : fallbackName
      ? createAIProvider(fallbackName)
      : null;

  const timeoutMs =
    options?.timeoutMs ?? Number(process.env.AI_PRIMARY_TIMEOUT_MS ?? 25000);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const result = await primary.streamChat(messages, controller.signal);
      clearTimeout(timer);
      return { ...result, usedFallback: false };
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  } catch (primaryErr) {
    if (!fallback) {
      throw primaryErr;
    }
    const fallbackResult = await fallback.streamChat(messages);
    return { ...fallbackResult, usedFallback: true };
  }
}
