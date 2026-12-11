export interface ChatTurn {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIStreamResult {
  provider: string;
  model: string;
  stream: AsyncGenerator<string, void, unknown>;
}

export interface AIProvider {
  readonly name: string;
  readonly model: string;
  streamChat(messages: ChatTurn[], signal?: AbortSignal): Promise<AIStreamResult>;
  healthCheck(): Promise<{ ok: boolean; provider: string; model: string; detail?: string }>;
}
