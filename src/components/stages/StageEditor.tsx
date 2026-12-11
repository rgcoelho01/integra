"use client";

import { useState, useEffect } from "react";
import { Save, MessageSquare, Send, Clock, CheckCircle2 } from "lucide-react";
import type { StageDefinition } from "@/lib/pedagogy/stages";
import type { ProjectSection, SectionComment } from "@/types/domain";
import type { OnlinePresenceUser } from "@/components/collaboration/PresenceBar";

interface StageEditorProps {
  stageDef: StageDefinition;
  sections: ProjectSection[];
  comments: SectionComment[];
  onlineUsers: OnlinePresenceUser[];
  currentUserId: string;
  onSaveSection: (
    sectionKey: string,
    content: Record<string, string>
  ) => Promise<void>;
  onAddComment: (sectionKey: string, body: string) => Promise<void>;
  onFocusSection: (sectionKey: string | null) => void;
}

export function StageEditor({
  stageDef,
  sections,
  comments,
  onlineUsers,
  currentUserId,
  onSaveSection,
  onAddComment,
  onFocusSection,
}: StageEditorProps) {
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>(
    {}
  );
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Sincroniza rascunhos quando chegam atualizações via Realtime
  useEffect(() => {
    const nextDrafts: Record<string, Record<string, string>> = {};
    for (const secDef of stageDef.sections) {
      const existing = sections.find(
        (s) => s.stage === stageDef.number && s.section_key === secDef.key
      );
      nextDrafts[secDef.key] = { ...(existing?.content ?? {}) };
    }
    setDrafts(nextDrafts);
  }, [stageDef, sections]);

  function updateField(sectionKey: string, fieldKey: string, value: string) {
    setDrafts((prev) => ({
      ...prev,
      [sectionKey]: {
        ...(prev[sectionKey] ?? {}),
        [fieldKey]: value,
      },
    }));
  }

  async function handleSave(sectionKey: string) {
    setSavingKey(sectionKey);
    try {
      await onSaveSection(sectionKey, drafts[sectionKey] ?? {});
      setSavedKey(sectionKey);
      setTimeout(() => setSavedKey(null), 2000);
    } finally {
      setSavingKey(null);
    }
  }

  async function handleCommentSubmit(sectionKey: string, e: React.FormEvent) {
    e.preventDefault();
    const text = (commentDrafts[sectionKey] ?? "").trim();
    if (!text) return;
    setCommentDrafts((prev) => ({ ...prev, [sectionKey]: "" }));
    await onAddComment(sectionKey, text);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-800">
          {stageDef.papertPrinciple}
        </span>
        <h2 className="mt-1 text-xl font-bold text-slate-900">
          {stageDef.title}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{stageDef.subtitle}</p>
      </div>

      {stageDef.sections.map((secDef) => {
        const currentContent = drafts[secDef.key] ?? {};
        const existing = sections.find(
          (s) => s.stage === stageDef.number && s.section_key === secDef.key
        );
        const editorsHere = onlineUsers.filter(
          (u) => u.userId !== currentUserId && u.editingSection === secDef.key
        );
        const sectionComments = comments.filter(
          (c) => c.stage === stageDef.number && c.section_key === secDef.key
        );

        return (
          <div
            key={secDef.key}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {secDef.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {secDef.description}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {editorsHere.length > 0 && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                    {editorsHere.map((e) => e.name).join(", ")} editando...
                  </span>
                )}
                {existing && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="h-3 w-3" />v{existing.version}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {secDef.fields.map((field) => (
                <div key={field.key}>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    {field.label}
                  </label>
                  <textarea
                    rows={field.rows ?? 3}
                    value={currentContent[field.key] ?? ""}
                    onFocus={() => onFocusSection(secDef.key)}
                    onBlur={() => onFocusSection(null)}
                    onChange={(e) =>
                      updateField(secDef.key, field.key, e.target.value)
                    }
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-end gap-3">
              {savedKey === secDef.key && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Salvo e sincronizado!
                </span>
              )}
              <button
                type="button"
                onClick={() => handleSave(secDef.key)}
                disabled={savingKey === secDef.key}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingKey === secDef.key
                  ? "Salvando..."
                  : "Salvar bloco para o grupo"}
              </button>
            </div>

            {/* Comentários de coautoria por bloco */}
            <div className="mt-6 border-t border-slate-100 pt-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                Notas entre coautores ({sectionComments.length})
              </h4>

              {sectionComments.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {sectionComments.map((c) => (
                    <li
                      key={c.id}
                      className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700"
                    >
                      <span className="font-semibold text-slate-900">
                        {c.author_name || "Docente"}:
                      </span>{" "}
                      {c.body}
                    </li>
                  ))}
                </ul>
              )}

              <form
                onSubmit={(e) => handleCommentSubmit(secDef.key, e)}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={commentDrafts[secDef.key] ?? ""}
                  onChange={(e) =>
                    setCommentDrafts((prev) => ({
                      ...prev,
                      [secDef.key]: e.target.value,
                    }))
                  }
                  placeholder="Deixar observação para os colegas neste bloco..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Send className="h-3 w-3" />
                  Enviar
                </button>
              </form>
            </div>
          </div>
        );
      })}
    </div>
  );
}
