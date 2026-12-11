import type { AIProvider, AIStreamResult, ChatTurn } from "../types";

export class GeminiProvider implements AIProvider {
  readonly name = "gemini";
  readonly model: string;
  private readonly apiKey: string;

  constructor(options?: { apiKey?: string; model?: string }) {
    this.apiKey = options?.apiKey ?? process.env.GEMINI_API_KEY ?? "";
    this.model =
      options?.model ?? process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  }

  async streamChat(
    messages: ChatTurn[],
    signal?: AbortSignal
  ): Promise<AIStreamResult> {
    if (!this.apiKey) {
      throw new Error("GEMINI_API_KEY não configurada.");
    }

    const systemMsg = messages.find((m) => m.role === "system")?.content;
    const contents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.model
    )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(this.apiKey)}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(systemMsg
          ? { systemInstruction: { parts: [{ text: systemMsg }] } }
          : {}),
        contents,
        generationConfig: { temperature: 0.6 },
      }),
      signal,
    });

    if (!response.ok || !response.body) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Gemini respondeu ${response.status}: ${detail}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    async function* generate() {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const payload = trimmed.slice(5).trim();
            if (!payload) continue;
            try {
              const parsed = JSON.parse(payload) as {
                candidates?: {
                  content?: { parts?: { text?: string }[] };
                }[];
              };
              const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
              if (text) yield text;
            } catch {
              // ignora chunks vazios
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    }

    return {
      provider: this.name,
      model: this.model,
      stream: generate(),
    };
  }

  async healthCheck() {
    return {
      ok: Boolean(this.apiKey),
      provider: this.name,
      model: this.model,
      detail: this.apiKey ? "Chave configurada" : "Chave ausente",
    };
  }
}
