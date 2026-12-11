"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Printer,
  Cpu,
  WifiOff,
  CheckCircle2,
  Download,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { STAGES } from "@/lib/pedagogy/stages";
import { logResearchEvent } from "@/lib/research/logger";
import type {
  Project,
  ProjectKitItem,
  ProjectMember,
  ProjectSection,
} from "@/types/domain";

interface ApplicationGuideClientProps {
  userId: string;
  project: Project;
  members: ProjectMember[];
  sections: ProjectSection[];
  kitItems: ProjectKitItem[];
}

export function ApplicationGuideClient({
  userId,
  project,
  members,
  sections,
  kitItems,
}: ApplicationGuideClientProps) {
  const [cachedOffline, setCachedOffline] = useState(false);
  const [exporting, setExporting] = useState(false);

  const workingKit = kitItems.filter((i) => i.status === "working");
  const prototypeKit = workingKit.filter((i) => i.used_in_prototype);
  const itemsToDisplay = prototypeKit.length > 0 ? prototypeKit : workingKit;

  // Salva cópia local para consulta offline em sala de aula
  useEffect(() => {
    try {
      localStorage.setItem(
        `integra:guide:${project.id}`,
        JSON.stringify({
          savedAt: new Date().toISOString(),
          project,
          members,
          sections,
          kitItems,
        })
      );
      setCachedOffline(true);
    } catch {
      // ignora se storage indisponível
    }
  }, [project, members, sections, kitItems]);

  async function recordSnapshot(format: "print" | "markdown") {
    const supabase = createClient();
    const snapshot = {
      project_title: project.title,
      education_level: project.education_level,
      scaffolding_level: project.scaffolding_level,
      disciplines: members.map((m) => m.discipline).filter(Boolean),
      sections: sections.map((s) => ({
        stage: s.stage,
        section_key: s.section_key,
        content: s.content,
      })),
      working_kit_items: itemsToDisplay.map((i) => ({
        name: i.custom_name,
        module: i.module_slug,
        used_in_prototype: i.used_in_prototype,
      })),
    };

    await supabase.from("guide_snapshots").insert({
      project_id: project.id,
      exported_by: userId,
      format,
      snapshot_json: snapshot,
    });

    await logResearchEvent(supabase, {
      project_id: project.id,
      user_id: userId,
      event_type: "guide_exported",
      payload: { format, sections_count: sections.length },
    });
  }

  async function handlePrintPdf() {
    setExporting(true);
    try {
      await recordSnapshot("print");
      window.print();
    } finally {
      setExporting(false);
    }
  }

  async function handleDownloadMarkdown() {
    setExporting(true);
    try {
      await recordSnapshot("markdown");
      const lines: string[] = [
        `# Roteiro de Aplicação — ${project.title}`,
        ``,
        `- **Contexto / Nível:** ${project.education_level}`,
        `- **Disciplinas / Coautores:** ${
          members.map((m) => m.discipline).filter(Boolean).join(", ") || "Não informado"
        }`,
        ``,
      ];

      for (const st of STAGES) {
        lines.push(`## ${st.title}`);
        for (const secDef of st.sections) {
          const sec = sections.find(
            (s) => s.stage === st.number && s.section_key === secDef.key
          );
          for (const field of secDef.fields) {
            const val = sec?.content?.[field.key]?.trim();
            if (val) {
              lines.push(`### ${field.label}`);
              lines.push(val);
              lines.push("");
            }
          }
        }
      }

      if (itemsToDisplay.length > 0) {
        lines.push(`## Componentes do Kit Maker Selecionados`);
        for (const item of itemsToDisplay) {
          lines.push(
            `- ${item.custom_name} (${item.module_slug})${
              item.specs ? ` — ${item.specs}` : ""
            }`
          );
        }
      }

      const blob = new Blob([lines.join("\n")], {
        type: "text/markdown;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `roteiro-${project.group_code.toLowerCase()}.md`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 py-6">
      <div className="no-print mx-auto mb-5 flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4">
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao Projeto
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {cachedOffline && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
              <WifiOff className="h-3 w-3" />
              Salvo para leitura offline
            </span>
          )}
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Baixar Markdown
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            <Printer className="h-4 w-4" />
            Imprimir / Salvar PDF
          </button>
        </div>
      </div>

      {/* Documento imprimível */}
      <article className="print-container mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <header className="border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-teal-800">
            <span className="font-bold uppercase tracking-wider">
              Integra • Roteiro de Aplicação em Sala
            </span>
            <span className="font-mono text-slate-500">
              {project.group_code}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {project.title}
          </h1>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
            <span>
              <strong>Contexto:</strong> {project.education_level}
            </span>
            <span>•</span>
            <span>
              <strong>Disciplinas:</strong>{" "}
              {members.map((m) => m.discipline).filter(Boolean).join(", ") ||
                "Não informadas"}
            </span>
          </div>
        </header>

        <div className="mt-8 space-y-8">
          {STAGES.map((st) => (
            <section key={st.number} className="space-y-3">
              <div className="border-l-4 border-teal-700 pl-3">
                <h2 className="text-lg font-bold text-slate-900">{st.title}</h2>
                <p className="text-xs text-slate-500">{st.papertPrinciple}</p>
              </div>

              {st.sections.map((secDef) => {
                const sec = sections.find(
                  (s) => s.stage === st.number && s.section_key === secDef.key
                );
                return (
                  <div key={secDef.key} className="space-y-3 pl-4">
                    {secDef.fields.map((field) => {
                      const val = sec?.content?.[field.key]?.trim();
                      return (
                        <div key={field.key}>
                          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                            {field.label}
                          </h3>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                            {val || (
                              <span className="italic text-slate-400">
                                Não preenchido ainda.
                              </span>
                            )}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {st.number === 3 && (
                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
                    <Cpu className="h-4 w-4 text-teal-700" />
                    Componentes Funcionais do Kit Selecionados (
                    {itemsToDisplay.length})
                  </h3>
                  {itemsToDisplay.length === 0 ? (
                    <p className="mt-1 text-xs italic text-slate-400">
                      Nenhum componente funcional selecionado ainda.
                    </p>
                  ) : (
                    <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {itemsToDisplay.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start gap-1.5 text-xs text-slate-800"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>
                            <strong>{item.custom_name}</strong>{" "}
                            <span className="text-slate-500">
                              [{item.module_slug}]
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
