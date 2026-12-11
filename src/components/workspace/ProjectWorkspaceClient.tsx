"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { STAGES, getStageDefinition } from "@/lib/pedagogy/stages";
import { getKitCatalogBySlug } from "@/lib/kits/catalog";
import { computeProgressiveScaffolding } from "@/lib/pedagogy/scaffolding";
import { logResearchEvent } from "@/lib/research/logger";
import {
  PresenceBar,
  type OnlinePresenceUser,
} from "@/components/collaboration/PresenceBar";
import { StageEditor } from "@/components/stages/StageEditor";
import { KitInventoryPanel } from "@/components/kits/KitInventoryPanel";
import { MediatorChatPanel } from "@/components/ai/MediatorChatPanel";
import type {
  AICriticalActionRecord,
  AIMessageRecord,
  CriticalActionType,
  Profile,
  Project,
  ProjectKitItem,
  ProjectMember,
  ProjectSection,
  ScaffoldingLevel,
  SectionComment,
  StageNumber,
} from "@/types/domain";

interface ProjectWorkspaceClientProps {
  profile: Profile;
  initialProject: Project;
  members: ProjectMember[];
  memberNames: Record<string, string>;
  initialSections: ProjectSection[];
  initialComments: SectionComment[];
  initialKitItems: ProjectKitItem[];
  initialMessages: AIMessageRecord[];
  initialCriticalActions: AICriticalActionRecord[];
}

export function ProjectWorkspaceClient({
  profile,
  initialProject,
  members,
  memberNames,
  initialSections,
  initialComments,
  initialKitItems,
  initialMessages,
  initialCriticalActions,
}: ProjectWorkspaceClientProps) {
  const supabase = useMemo(() => createClient(), []);
  const [project, setProject] = useState<Project>(initialProject);
  const [stage, setStage] = useState<StageNumber>(initialProject.current_stage);
  const [sections, setSections] = useState<ProjectSection[]>(initialSections);
  const [comments, setComments] = useState<SectionComment[]>(initialComments);
  const [kitItems, setKitItems] = useState<ProjectKitItem[]>(initialKitItems);
  const [messages, setMessages] = useState<AIMessageRecord[]>(initialMessages);
  const [criticalActions, setCriticalActions] = useState<
    AICriticalActionRecord[]
  >(initialCriticalActions);
  const [onlineUsers, setOnlineUsers] = useState<OnlinePresenceUser[]>([]);

  const stageEnteredAtRef = useRef<number>(Date.now());
  const presenceChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(
    null
  );

  const myMembership = members.find((m) => m.user_id === profile.id);
  const stageDef = getStageDefinition(stage);

  // ============================================================================
  // Supabase Realtime: Presença + Sincronização de Blocos, Kit, Chat e Projeto
  // ============================================================================
  useEffect(() => {
    const channel = supabase.channel(`project:${project.id}`, {
      config: { presence: { key: profile.id } },
    });
    presenceChannelRef.current = channel;

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{
          userId: string;
          name: string;
          discipline: string;
          editingSection: string | null;
        }>();
        const users: OnlinePresenceUser[] = [];
        Object.values(state).forEach((entries) => {
          const latest = entries[entries.length - 1];
          if (latest) users.push(latest);
        });
        setOnlineUsers(users);
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "project_sections",
          filter: `project_id=eq.${project.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const next = payload.new as ProjectSection;
            setSections((prev) => {
              const idx = prev.findIndex((s) => s.id === next.id);
              if (idx >= 0) {
                const copy = [...prev];
                copy[idx] = next;
                return copy;
              }
              return [...prev, next];
            });
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "section_comments",
          filter: `project_id=eq.${project.id}`,
        },
        (payload) => {
          const next = payload.new as SectionComment;
          setComments((prev) =>
            prev.some((c) => c.id === next.id)
              ? prev
              : [
                  ...prev,
                  {
                    ...next,
                    author_name: memberNames[next.author_id] || "Docente",
                  },
                ]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "project_kit_items",
          filter: `project_id=eq.${project.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const next = payload.new as ProjectKitItem;
            setKitItems((prev) =>
              prev.some((i) => i.id === next.id) ? prev : [...prev, next]
            );
          } else if (payload.eventType === "UPDATE") {
            const next = payload.new as ProjectKitItem;
            setKitItems((prev) =>
              prev.map((i) => (i.id === next.id ? next : i))
            );
          } else if (payload.eventType === "DELETE") {
            const old = payload.old as { id: string };
            setKitItems((prev) => prev.filter((i) => i.id !== old.id));
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ai_messages",
          filter: `project_id=eq.${project.id}`,
        },
        (payload) => {
          const next = payload.new as AIMessageRecord;
          setMessages((prev) =>
            prev.some((m) => m.id === next.id) ? prev : [...prev, next]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ai_critical_actions",
          filter: `project_id=eq.${project.id}`,
        },
        (payload) => {
          const next = payload.new as AICriticalActionRecord;
          setCriticalActions((prev) =>
            prev.some((a) => a.id === next.id) ? prev : [...prev, next]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "projects",
          filter: `id=eq.${project.id}`,
        },
        (payload) => {
          setProject(payload.new as Project);
        }
      )
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            userId: profile.id,
            name: profile.full_name || profile.pseudonym_code,
            discipline: myMembership?.discipline || "",
            editingSection: null,
          });
        }
      });

    void logResearchEvent(supabase, {
      project_id: project.id,
      user_id: profile.id,
      event_type: "stage_entered",
      stage,
    });

    return () => {
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  // ============================================================================
  // Recálculo progressivo do Scaffolding (quando em modo automático)
  // ============================================================================
  async function syncScaffoldingIfAuto(
    targetStage: StageNumber,
    nextSections: ProjectSection[],
    nextActions: AICriticalActionRecord[]
  ) {
    if (project.scaffolding_mode !== "auto") return;

    const completedCount = nextSections.filter((s) =>
      Object.values(s.content ?? {}).some((v) => v && v.trim().length > 10)
    ).length;
    const criticalCount = nextActions.filter(
      (a) => a.action === "adapted" || a.action === "rejected"
    ).length;

    const recommended = computeProgressiveScaffolding({
      stage: targetStage,
      completedSectionsCount: completedCount,
      criticalAdaptOrRejectCount: criticalCount,
    });

    if (recommended !== project.scaffolding_level) {
      await supabase
        .from("projects")
        .update({
          scaffolding_level: recommended,
          updated_at: new Date().toISOString(),
        })
        .eq("id", project.id);

      await logResearchEvent(supabase, {
        project_id: project.id,
        user_id: profile.id,
        event_type: "scaffolding_changed",
        stage: targetStage,
        payload: {
          from: project.scaffolding_level,
          to: recommended,
          reason: "auto_progression",
        },
      });
    }
  }

  async function handleStageChange(nextStage: StageNumber) {
    if (nextStage === stage) return;
    const durationSec = Math.round(
      (Date.now() - stageEnteredAtRef.current) / 1000
    );

    await logResearchEvent(supabase, {
      project_id: project.id,
      user_id: profile.id,
      event_type: "stage_exited",
      stage,
      payload: { duration_seconds: durationSec, next_stage: nextStage },
    });

    stageEnteredAtRef.current = Date.now();
    setStage(nextStage);

    await supabase
      .from("projects")
      .update({
        current_stage: nextStage,
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id);

    await logResearchEvent(supabase, {
      project_id: project.id,
      user_id: profile.id,
      event_type: "stage_entered",
      stage: nextStage,
    });

    await syncScaffoldingIfAuto(nextStage, sections, criticalActions);
  }

  function handleFocusSection(sectionKey: string | null) {
    if (!presenceChannelRef.current) return;
    void presenceChannelRef.current.track({
      userId: profile.id,
      name: profile.full_name || profile.pseudonym_code,
      discipline: myMembership?.discipline || "",
      editingSection: sectionKey,
    });
  }

  async function handleSaveSection(
    sectionKey: string,
    content: Record<string, string>
  ) {
    const existing = sections.find(
      (s) => s.stage === stage && s.section_key === sectionKey
    );
    const nextVersion = (existing?.version ?? 0) + 1;
    const now = new Date().toISOString();

    const { data: saved, error } = await supabase
      .from("project_sections")
      .upsert(
        {
          id: existing?.id,
          project_id: project.id,
          stage,
          section_key: sectionKey,
          content,
          version: nextVersion,
          updated_by: profile.id,
          updated_at: now,
        },
        { onConflict: "project_id,stage,section_key" }
      )
      .select("*")
      .single<ProjectSection>();

    if (error || !saved) return;

    await supabase.from("section_revisions").insert({
      section_id: saved.id,
      project_id: project.id,
      stage,
      section_key: sectionKey,
      previous_content: existing?.content ?? null,
      new_content: content,
      author_id: profile.id,
    });

    await logResearchEvent(supabase, {
      project_id: project.id,
      user_id: profile.id,
      event_type: "section_saved",
      stage,
      payload: {
        section_key: sectionKey,
        version: nextVersion,
        chars_total: Object.values(content).join("").length,
      },
    });

    const nextSections = sections.some((s) => s.id === saved.id)
      ? sections.map((s) => (s.id === saved.id ? saved : s))
      : [...sections, saved];
    setSections(nextSections);

    await syncScaffoldingIfAuto(stage, nextSections, criticalActions);
  }

  async function handleAddComment(sectionKey: string, body: string) {
    const { data } = await supabase
      .from("section_comments")
      .insert({
        project_id: project.id,
        stage,
        section_key: sectionKey,
        author_id: profile.id,
        body,
      })
      .select("*")
      .single<SectionComment>();

    if (data) {
      await logResearchEvent(supabase, {
        project_id: project.id,
        user_id: profile.id,
        event_type: "comment_added",
        stage,
        payload: { section_key: sectionKey, chars: body.length },
      });
    }
  }

  async function handleLoadKitModule(moduleSlug: string) {
    const catalog = getKitCatalogBySlug(moduleSlug);
    if (!catalog) return;

    const rows = catalog.components.map((comp) => ({
      project_id: project.id,
      module_slug: catalog.slug,
      custom_name: comp.name,
      category: comp.category,
      specs: comp.specs,
      status: "working" as const,
      used_in_prototype: false,
      updated_by: profile.id,
    }));

    const { data } = await supabase
      .from("project_kit_items")
      .insert(rows)
      .select("*");

    if (data) {
      await logResearchEvent(supabase, {
        project_id: project.id,
        user_id: profile.id,
        event_type: "kit_module_loaded",
        stage,
        payload: { module_slug: moduleSlug, items_count: rows.length },
      });
    }
  }

  async function handleAddCustomKitItem(
    name: string,
    category: string,
    specs: string
  ) {
    const { data } = await supabase
      .from("project_kit_items")
      .insert({
        project_id: project.id,
        module_slug: "custom",
        custom_name: name,
        category,
        specs,
        status: "working",
        used_in_prototype: true,
        updated_by: profile.id,
      })
      .select("*")
      .single<ProjectKitItem>();

    if (data) {
      await logResearchEvent(supabase, {
        project_id: project.id,
        user_id: profile.id,
        event_type: "kit_custom_item_added",
        stage,
        payload: { name, category },
      });
    }
  }

  async function handleUpdateKitItem(
    itemId: string,
    patch: Partial<Pick<ProjectKitItem, "status" | "used_in_prototype" | "notes">>
  ) {
    await supabase
      .from("project_kit_items")
      .update({
        ...patch,
        updated_by: profile.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", itemId);

    await logResearchEvent(supabase, {
      project_id: project.id,
      user_id: profile.id,
      event_type: "kit_item_updated",
      stage,
      payload: { item_id: itemId, ...patch },
    });
  }

  async function handleRecordCriticalAction(
    messageId: string,
    action: CriticalActionType,
    justification: string
  ) {
    const { data } = await supabase
      .from("ai_critical_actions")
      .insert({
        message_id: messageId,
        project_id: project.id,
        user_id: profile.id,
        action,
        justification,
      })
      .select("*")
      .single<AICriticalActionRecord>();

    if (data) {
      await logResearchEvent(supabase, {
        project_id: project.id,
        user_id: profile.id,
        event_type: "ai_critical_action",
        stage,
        payload: {
          message_id: messageId,
          action,
          has_justification: justification.length > 0,
        },
      });

      const nextActions = [...criticalActions, data];
      setCriticalActions(nextActions);
      await syncScaffoldingIfAuto(stage, sections, nextActions);
    }
  }

  async function handleManualScaffolding(level: ScaffoldingLevel) {
    const prevLevel = project.scaffolding_level;
    await supabase
      .from("projects")
      .update({
        scaffolding_level: level,
        scaffolding_mode: "manual_override",
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id);

    await logResearchEvent(supabase, {
      project_id: project.id,
      user_id: profile.id,
      event_type: "scaffolding_changed",
      stage,
      payload: { from: prevLevel, to: level, reason: "manual_override" },
    });
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Topbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Projetos
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                  {project.title}
                </h1>
                <span className="rounded-full bg-teal-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal-800">
                  {project.group_code}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {project.education_level} • {members.length} docente(s) coautor(es)
              </p>
            </div>
          </div>

          <Link
            href={`/projects/${project.id}/guide`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
          >
            <FileText className="h-4 w-4" />
            Roteiro de Aplicação (PDF / Offline)
          </Link>
        </div>

        {/* Stepper das 5 Etapas */}
        <nav className="border-t border-slate-100 bg-slate-50/70">
          <div className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 py-2 sm:px-6">
            {STAGES.map((s) => {
              const active = s.number === stage;
              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => handleStageChange(s.number)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-teal-700 text-white shadow-xs"
                      : "bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {s.number}
                  </span>
                  {s.shortTitle}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        <PresenceBar
          inviteCode={project.invite_code}
          onlineUsers={onlineUsers}
        />

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          {/* Coluna principal: Etapa + Inventário na Etapa 3 */}
          <div className="space-y-6 lg:col-span-7 xl:col-span-8">
            <StageEditor
              stageDef={stageDef}
              sections={sections}
              comments={comments}
              onlineUsers={onlineUsers}
              currentUserId={profile.id}
              onSaveSection={handleSaveSection}
              onAddComment={handleAddComment}
              onFocusSection={handleFocusSection}
            />

            {stage === 3 && (
              <KitInventoryPanel
                items={kitItems}
                onLoadModule={handleLoadKitModule}
                onAddCustomItem={handleAddCustomKitItem}
                onUpdateItem={handleUpdateKitItem}
              />
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={stage === 1}
                onClick={() => handleStageChange((stage - 1) as StageNumber)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Etapa anterior
              </button>

              {stage < 5 ? (
                <button
                  type="button"
                  onClick={() => handleStageChange((stage + 1) as StageNumber)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Próxima etapa
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <Link
                  href={`/projects/${project.id}/guide`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <FileText className="h-4 w-4" />
                  Visualizar Roteiro Final
                </Link>
              )}
            </div>
          </div>

          {/* Coluna lateral: IA Mediadora Compartilhada */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="lg:sticky lg:top-32">
              <MediatorChatPanel
                projectId={project.id}
                stage={stage}
                scaffoldingLevel={project.scaffolding_level}
                messages={messages}
                criticalActions={criticalActions}
                memberNames={memberNames}
                onRecordCriticalAction={handleRecordCriticalAction}
                onChangeScaffoldingManual={handleManualScaffolding}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
