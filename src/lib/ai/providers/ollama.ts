import type { AIProvider, AIStreamResult, ChatTurn } from "../types";

export class OllamaProvider implements AIProvider {
  readonly name = "ollama";
  readonly model: string;
  private readonly baseUrl: string;
  private readonly tunnelToken?: string;

  constructor(options?: {
    baseUrl?: string;
    model?: string;
    tunnelToken?: string;
  }) {
    this.baseUrl = (
      options?.baseUrl ??
      process.env.OLLAMA_BASE_URL ??
      "http://localhost:11434"
    ).replace(/\/$/, "");
    this.model = options?.model ?? process.env.OLLAMA_MODEL ?? "qwen2.5";
    this.tunnelToken = options?.tunnelToken ?? process.env.OLLAMA_TUNNEL_TOKEN;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.tunnelToken) {
      headers["X-Tunnel-Token"] = this.tunnelToken;
    }
    return headers;
  }

  async streamChat(
    messages: ChatTurn[],
    signal?: AbortSignal
  ): Promise<AIStreamResult> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({
        model: this.model,
        messages,
        stream: true,
        options: {
          temperature: 0.6,
        },
      }),
      signal,
    });

    if (!response.ok || !response.body) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Ollama respondeu ${response.status}: ${detail}`);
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
            if (!trimmed) continue;
            try {
              const parsed = JSON.parse(trimmed) as {
                message?: { content?: string };
              };
              if (parsed.message?.content) {
                yield parsed.message.content;
              }
            } catch {
              // ignora fragmentos parciais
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
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`, {
        headers: this.getHeaders(),
        signal: AbortSignal.timeout(5000),
      });
      return {
        ok: res.ok,
        provider: this.name,
        model: this.model,
        detail: res.ok ? "Ollama acessível" : `HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        ok: false,
        provider: this.name,
        model: this.model,
        detail: err instanceof Error ? err.message : "Falha de conexão",
      };
    }
  }
}
