"use client";

import { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Send,
  Check,
  PencilLine,
  X,
  Info,
  Gauge,
} from "lucide-react";
import { SCAFFOLDING_INFO } from "@/lib/pedagogy/scaffolding";
import type {
  AICriticalActionRecord,
  AIMessageRecord,
  CriticalActionType,
  ScaffoldingLevel,
  StageNumber,
} from "@/types/domain";

interface MediatorChatPanelProps {
  projectId: string;
  stage: StageNumber;
  scaffoldingLevel: ScaffoldingLevel;
  messages: AIMessageRecord[];
  criticalActions: AICriticalActionRecord[];
  memberNames: Record<string, string>;
  onRecordCriticalAction: (
    messageId: string,
    action: CriticalActionType,
    justification: string
  ) => Promise<void>;
  onChangeScaffoldingManual?: (level: ScaffoldingLevel) => Promise<void>;
}

const ACTION_LABELS: Record<CriticalActionType, string> = {
  accepted: "Aceitei",
  adapted: "Adaptei",
  rejected: "Rejeitei",
};

export function MediatorChatPanel({
  projectId,
  stage,
  scaffoldingLevel,
  messages,
  criticalActions,
  memberNames,
  onRecordCriticalAction,
  onChangeScaffoldingManual,
}: MediatorChatPanelProps) {
  const [input, setInput] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estado para modal/caixa inline de justificativa crítica
  const [pendingAction, setPendingAction] = useState<{
    messageId: string;
    action: CriticalActionType;
  } | null>(null);
  const [justification, setJustification] = useState("");
  const [savingAction, setSavingAction] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stageMessages = messages.filter((m) => m.stage === stage);
  const scaffMeta = SCAFFOLDING_INFO[scaffoldingLevel];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [stageMessages.length, streamingText]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setInput("");
    setError(null);
    setSending(true);
    setStreamingText("");

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          stage,
          message: trimmed,
        }),
      });

      if (!response.ok || !response.body) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(
          errData.error ||
            "Não foi possível obter resposta da IA mediadora."
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith("data:")) continue;
          try {
            const payload = JSON.parse(line.slice(5).trim()) as {
              type: string;
              text?: string;
              error?: string;
            };
            if (payload.type === "delta" && payload.text) {
              setStreamingText((prev) => prev + payload.text);
            } else if (payload.type === "error") {
              setError(payload.error || "Erro na resposta da IA.");
            }
          } catch {
            // ignora fragmentos parciais
          }
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao conversar com a IA."
      );
    } finally {
      setStreamingText("");
      setSending(false);
    }
  }

  async function confirmCriticalAction(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingAction) return;
    setSavingAction(true);
    try {
      await onRecordCriticalAction(
        pendingAction.messageId,
        pendingAction.action,
        justification.trim()
      );
      setPendingAction(null);
      setJustification("");
    } finally {
      setSavingAction(false);
    }
  }

  return (
    <aside className="flex h-[calc(100vh-11rem)] min-h-[520px] flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Cabeçalho com Scaffolding Visível */}
      <div className="border-b border-slate-200 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Sparkles className="h-4 w-4 text-teal-700" />
            IA Mediadora (Chat do Grupo)
          </h3>
          <span className="text-[11px] text-slate-400">Etapa {stage}/5</span>
        </div>

        <div
          className={`mt-2.5 rounded-xl border p-2.5 text-xs ${scaffMeta.badgeColor}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-bold">
              <Gauge className="h-3.5 w-3.5" />
              {scaffMeta.label}
            </span>
            {onChangeScaffoldingManual && (
              <select
                aria-label="Ajustar nível de andaime"
                value={scaffoldingLevel}
                onChange={(e) =>
                  onChangeScaffoldingManual(e.target.value as ScaffoldingLevel)
                }
                className="rounded border border-current/30 bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold"
              >
                <option value="alto">Alto</option>
                <option value="medio">Médio</option>
                <option value="autonomo">Autônomo</option>
              </select>
            )}
          </div>
          <p className="mt-1 text-[11px] leading-snug opacity-90">
            {scaffMeta.description}
          </p>
        </div>
      </div>

      {/* Histórico de mensagens */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {stageMessages.length === 0 && !streamingText && (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <p className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Info className="h-3.5 w-3.5 text-teal-700" />
              Como dialogar criticamente nesta etapa
            </p>
            <p className="mt-1.5 leading-relaxed">
              Compartilhe dúvidas, hipóteses ou rascunhos do grupo. Em vez de
              entregar pronto, a IA vai provocar decisões alinhadas ao kit real
              da escola. Depois de cada resposta, registre se você{" "}
              <strong>Aceitou</strong>, <strong>Adaptou</strong> ou{" "}
              <strong>Rejeitou</strong>.
            </p>
          </div>
        )}

        {stageMessages.map((msg) => {
          const isAi = msg.sender_type === "ai";
          const msgActions = criticalActions.filter(
            (a) => a.message_id === msg.id
          );

          return (
            <div
              key={msg.id}
              className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                isAi
                  ? "border border-slate-200 bg-slate-50 text-slate-800"
                  : "ml-6 bg-teal-700 text-white"
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-2 text-[10px] opacity-75">
                <span className="font-semibold">
                  {isAi
                    ? `IA Mediadora (${msg.model || msg.provider || "local"})`
                    : memberNames[msg.author_id ?? ""] || "Docente"}
                </span>
                <span>Andaime: {msg.scaffolding_level}</span>
              </div>

              <div className="whitespace-pre-wrap">{msg.content}</div>

              {isAi && (
                <div className="mt-3 border-t border-slate-200/80 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({
                          messageId: msg.id,
                          action: "accepted",
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-50"
                    >
                      <Check className="h-3 w-3" />
                      Aceitar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({
                          messageId: msg.id,
                          action: "adapted",
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-white px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-50"
                    >
                      <PencilLine className="h-3 w-3" />
                      Adaptar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({
                          messageId: msg.id,
                          action: "rejected",
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                    >
                      <X className="h-3 w-3" />
                      Rejeitar
                    </button>
                  </div>

                  {pendingAction?.messageId === msg.id && (
                    <form
                      onSubmit={confirmCriticalAction}
                      className="mt-2.5 space-y-2 rounded-xl border border-teal-200 bg-white p-2.5"
                    >
                      <p className="text-[11px] font-semibold text-teal-900">
                        Registro crítico ({ACTION_LABELS[pendingAction.action]}):
                        por que você tomou essa decisão?
                      </p>
                      <input
                        type="text"
                        value={justification}
                        onChange={(e) => setJustification(e.target.value)}
                        placeholder="Ex.: Adaptei para o tempo da minha turma / a IA não considerou..."
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPendingAction(null)}
                          className="rounded-lg px-2.5 py-1 text-[11px] text-slate-500 hover:bg-slate-100"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={savingAction}
                          className="rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                        >
                          {savingAction ? "Salvando..." : "Registrar"}
                        </button>
                      </div>
                    </form>
                  )}

                  {msgActions.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {msgActions.map((act) => (
                        <p
                          key={act.id}
                          className="rounded-lg bg-white px-2 py-1 text-[11px] text-slate-600"
                        >
                          <strong>
                            {memberNames[act.user_id] || "Docente"} (
                            {ACTION_LABELS[act.action]})
                          </strong>
                          {act.justification ? `: ${act.justification}` : ""}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {streamingText && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-3.5 text-xs leading-relaxed text-slate-800">
            <div className="mb-1 text-[10px] font-semibold text-teal-800">
              IA Mediadora escrevendo...
            </div>
            <div className="whitespace-pre-wrap">{streamingText}</div>
          </div>
        )}
      </div>

      {/* Entrada de mensagem */}
      <div className="border-t border-slate-200 p-3">
        {error && (
          <p className="mb-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700">
            {error}
          </p>
        )}
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            placeholder="Pergunte, questione ou peça mediação nesta etapa..."
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none disabled:bg-slate-50"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center justify-center rounded-xl bg-teal-700 px-3.5 py-2 text-white transition hover:bg-teal-800 disabled:opacity-50"
            aria-label="Enviar mensagem para a IA mediadora"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </aside>
  );
}
