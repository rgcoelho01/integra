import { describe, expect, it } from "vitest";
import { streamWithFallback } from "./router";
import type { AIProvider, ChatTurn } from "./types";

function makeMockProvider(
  name: string,
  model: string,
  chunks: string[],
  shouldFail = false
): AIProvider {
  return {
    name,
    model,
    async streamChat() {
      if (shouldFail) {
        throw new Error(`${name} indisponivel`);
      }
      async function* gen() {
        for (const c of chunks) {
          yield c;
        }
      }
      return { provider: name, model, stream: gen() };
    },
    async healthCheck() {
      return { ok: !shouldFail, provider: name, model };
    },
  };
}

describe("streamWithFallback", () => {
  const sampleMessages: ChatTurn[] = [{ role: "user", content: "Ola" }];

  it("usa o provedor principal (Ollama) quando disponivel", async () => {
    const primary = makeMockProvider("ollama", "qwen2.5", ["Ola, ", "professor!"]);
    const fallback = makeMockProvider("gemini", "gemini-2.0-flash", ["Fallback"]);

    const res = await streamWithFallback(sampleMessages, { primary, fallback });
    let text = "";
    for await (const c of res.stream) text += c;

    expect(res.usedFallback).toBe(false);
    expect(res.provider).toBe("ollama");
    expect(res.model).toBe("qwen2.5");
    expect(text).toBe("Ola, professor!");
  });

  it("aciona fallback automaticamente quando o provedor principal falha", async () => {
    const primary = makeMockProvider("ollama", "qwen2.5", [], true);
    const fallback = makeMockProvider("gemini", "gemini-2.0-flash", [
      "Resposta ",
      "via fallback",
    ]);

    const res = await streamWithFallback(sampleMessages, { primary, fallback });
    let text = "";
    for await (const c of res.stream) text += c;

    expect(res.usedFallback).toBe(true);
    expect(res.provider).toBe("gemini");
    expect(text).toBe("Resposta via fallback");
  });
});
