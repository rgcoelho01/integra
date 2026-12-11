import type { AIProvider, AIStreamResult, ChatTurn } from "../types";

export class OpenAICompatibleProvider implements AIProvider {
  readonly name = "openai-compatible";
  readonly model: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(options?: { baseUrl?: string; apiKey?: string; model?: string }) {
    this.baseUrl = (
      options?.baseUrl ??
      process.env.OPENAI_COMPAT_BASE_URL ??
      "https://api.groq.com/openai/v1"
    ).replace(/\/$/, "");
    this.apiKey = options?.apiKey ?? process.env.OPENAI_COMPAT_API_KEY ?? "";
    this.model =
      options?.model ??
      process.env.OPENAI_COMPAT_MODEL ??
      "llama-3.3-70b-versatile";
  }

  async streamChat(
    messages: ChatTurn[],
    signal?: AbortSignal
  ): Promise<AIStreamResult> {
    if (!this.apiKey) {
      throw new Error("OPENAI_COMPAT_API_KEY não configurada.");
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        stream: true,
        temperature: 0.6,
      }),
      signal,
    });

    if (!response.ok || !response.body) {
      const detail = await response.text().catch(() => "");
      throw new Error(
        `Provedor OpenAI-compatible respondeu ${response.status}: ${detail}`
      );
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
            if (!payload || payload === "[DONE]") continue;
            try {
              const parsed = JSON.parse(payload) as {
                choices?: { delta?: { content?: string } }[];
              };
              const token = parsed.choices?.[0]?.delta?.content;
              if (token) yield token;
            } catch {
              // ignora keep-alive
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
