import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { streamWithFallback } from "@/lib/ai/router";
import type { ChatTurn } from "@/lib/ai/types";
import {
  buildMediatorSystemPrompt,
  PROMPT_VERSION,
} from "@/lib/pedagogy/scaffolding";
import { logResearchEvent } from "@/lib/research/logger";
import type {
  AIMessageRecord,
  Project,
  ProjectKitItem,
  ProjectSection,
  StageNumber,
} from "@/types/domain";

export const runtime = "nodejs";
export const maxDuration = 60;

const chatRequestSchema = z.object({
  projectId: z.string().uuid(),
  stage: z.number().int().min(1).max(5),
  message: z.string().min(1).max(4000),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload inválido.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { projectId, message } = parsed.data;
    const stage = parsed.data.stage as StageNumber;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { data: project, error: projectErr } = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .single<Project>();

    if (projectErr || !project) {
      return NextResponse.json(
        { error: "Projeto não encontrado ou sem permissão." },
        { status: 404 }
      );
    }

    // 1. Grava mensagem do docente imediatamente (dispara Realtime para coautores)
    const { error: insertTeacherErr } = await supabase
      .from("ai_messages")
      .insert({
        project_id: projectId,
        stage,
        sender_type: "teacher",
        author_id: user.id,
        content: message.trim(),
        scaffolding_level: project.scaffolding_level,
        prompt_version: PROMPT_VERSION,
      });

    if (insertTeacherErr) {
      return NextResponse.json(
        { error: "Erro ao salvar mensagem." },
        { status: 500 }
      );
    }

    // 2. Carrega contexto real do projeto (seções, kit funcional e histórico recente da etapa)
    const [sectionsRes, kitRes, historyRes] = await Promise.all([
      supabase
        .from("project_sections")
        .select("*")
        .eq("project_id", projectId),
      supabase
        .from("project_kit_items")
        .select("*")
        .eq("project_id", projectId),
      supabase
        .from("ai_messages")
        .select("*")
        .eq("project_id", projectId)
        .eq("stage", stage)
        .order("created_at", { ascending: true })
        .limit(16),
    ]);

    const systemPrompt = buildMediatorSystemPrompt({
      projectTitle: project.title,
      educationLevel: project.education_level,
      stage,
      scaffoldingLevel: project.scaffolding_level,
      sections: (sectionsRes.data as ProjectSection[]) ?? [],
      kitItems: (kitRes.data as ProjectKitItem[]) ?? [],
    });

    const history = (historyRes.data as AIMessageRecord[]) ?? [];
    const turns: ChatTurn[] = [
      { role: "system", content: systemPrompt },
      ...history.map((m) => ({
        role: (m.sender_type === "ai" ? "assistant" : "user") as
          | "assistant"
          | "user",
        content: m.content,
      })),
    ];

    const startedAt = Date.now();
    const aiResult = await streamWithFallback(turns);

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        let fullText = "";
        try {
          for await (const chunk of aiResult.stream) {
            fullText += chunk;
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ type: "delta", text: chunk })}\n\n`
              )
            );
          }

          const latencyMs = Date.now() - startedAt;

          const { data: savedAi } = await supabase
            .from("ai_messages")
            .insert({
              project_id: projectId,
              stage,
              sender_type: "ai",
              author_id: null,
              content: fullText.trim() || "(Sem resposta do modelo)",
              scaffolding_level: project.scaffolding_level,
              provider: aiResult.provider,
              model: aiResult.model,
              latency_ms: latencyMs,
              prompt_version: PROMPT_VERSION,
            })
            .select("*")
            .single<AIMessageRecord>();

          await logResearchEvent(supabase, {
            project_id: projectId,
            user_id: user.id,
            event_type: "ai_prompt_sent",
            stage,
            payload: {
              scaffolding_level: project.scaffolding_level,
              provider: aiResult.provider,
              model: aiResult.model,
              used_fallback: aiResult.usedFallback,
              latency_ms: latencyMs,
              prompt_chars: message.length,
              response_chars: fullText.length,
            },
          });

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "done",
                message: savedAi,
                provider: aiResult.provider,
                model: aiResult.model,
                usedFallback: aiResult.usedFallback,
              })}\n\n`
            )
          );
          controller.close();
        } catch (streamErr) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "error",
                error:
                  streamErr instanceof Error
                    ? streamErr.message
                    : "Erro no streaming da IA.",
              })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Não foi possível conectar à IA mediadora.",
      },
      { status: 502 }
    );
  }
}
