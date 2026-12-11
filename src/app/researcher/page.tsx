import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Database,
  FileJson,
  FileSpreadsheet,
  ShieldCheck,
} from "lucide-react";
import { requireAuthenticatedProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const CSV_DATASETS = [
  { key: "research_events", label: "Eventos de Telemetria (research_events)" },
  { key: "ai_messages", label: "Diálogos com IA Mediadora (ai_messages)" },
  {
    key: "ai_critical_actions",
    label: "Decisões Críticas: Aceitar/Adaptar/Rejeitar (ai_critical_actions)",
  },
  {
    key: "section_revisions",
    label: "Histórico de Revisões e Autoria (section_revisions)",
  },
  {
    key: "project_kit_items",
    label: "Inventário Real de Kits Maker (project_kit_items)",
  },
  { key: "projects", label: "Projetos e Scaffolding (projects)" },
  { key: "project_members", label: "Coautoria e Disciplinas (project_members)" },
  { key: "guide_snapshots", label: "Roteiros Exportados (guide_snapshots)" },
];

export default async function ResearcherPage() {
  const { profile } = await requireAuthenticatedProfile();
  if (profile.role !== "researcher") {
    redirect("/dashboard");
  }

  const supabase = await createClient();

  const [
    profilesCount,
    projectsCount,
    messagesCount,
    actionsCount,
    revisionsCount,
    eventsCount,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .not("tcle_accepted_at", "is", null),
    supabase.from("projects").select("id", { count: "exact", head: true }),
    supabase.from("ai_messages").select("id", { count: "exact", head: true }),
    supabase
      .from("ai_critical_actions")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("section_revisions")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("research_events")
      .select("id", { count: "exact", head: true }),
  ]);

  const metrics = [
    { label: "Docentes com TCLE", value: profilesCount.count ?? 0 },
    { label: "Projetos Integradores", value: projectsCount.count ?? 0 },
    { label: "Mensagens no Chat IA", value: messagesCount.count ?? 0 },
    { label: "Ações Críticas sobre IA", value: actionsCount.count ?? 0 },
    { label: "Revisões de Autoria", value: revisionsCount.count ?? 0 },
    { label: "Eventos de Telemetria", value: eventsCount.count ?? 0 },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar
            </Link>
            <div>
              <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                <Database className="h-5 w-5 text-teal-700" />
                Painel do Pesquisador — Integra
              </h1>
              <p className="text-xs text-slate-500">
                Exportação pseudonimizada (DOCENTE_XX / GRUPO_XX) para análise
                científica
              </p>
            </div>
          </div>

          <a
            href="/api/researcher/export?format=json"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
          >
            <FileJson className="h-4 w-4" />
            Exportar Pacote Completo (JSON)
          </a>
        </div>

        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <p className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            Todos os arquivos exportados removem nomes reais, e-mails e códigos
            de convite, substituindo UUIDs por códigos anônimos consistentes
            entre tabelas.
          </p>
        </div>

        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <p className="text-xs font-medium text-slate-500">{m.label}</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">
                {m.value}
              </p>
            </div>
          ))}
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <FileSpreadsheet className="h-5 w-5 text-teal-700" />
            Exportar Tabelas Individuais em CSV (Excel / R / Python)
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {CSV_DATASETS.map((ds) => (
              <a
                key={ds.key}
                href={`/api/researcher/export?format=csv&dataset=${ds.key}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-xs font-medium text-slate-700 transition hover:border-teal-400 hover:bg-teal-50/40"
              >
                <span>{ds.label}</span>
                <Download className="h-4 w-4 shrink-0 text-teal-700" />
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
