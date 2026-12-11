"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Users,
  LogOut,
  ArrowRight,
  Database,
  KeyRound,
  Layers,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { logResearchEvent } from "@/lib/research/logger";
import type { Profile, Project } from "@/types/domain";

interface MembershipSummary {
  project_id: string;
  discipline: string;
  role: string;
}

function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "INT-";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function DashboardClient({
  profile,
  initialProjects,
  memberships,
}: {
  profile: Profile;
  initialProjects: Project[];
  memberships: MembershipSummary[];
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [title, setTitle] = useState("");
  const [educationLevel, setEducationLevel] = useState("Ensino Médio");
  const [discipline, setDiscipline] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [joinDiscipline, setJoinDiscipline] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data: groupCodeData, error: groupErr } = await supabase.rpc(
        "generate_group_code"
      );
      if (groupErr) throw groupErr;

      const code = generateInviteCode();
      const { data: created, error: createErr } = await supabase
        .from("projects")
        .insert({
          title: title.trim(),
          group_code: groupCodeData as string,
          invite_code: code,
          education_level: educationLevel.trim() || "Ensino Médio",
          created_by: profile.id,
        })
        .select("*")
        .single<Project>();

      if (createErr || !created) throw createErr ?? new Error("Falha ao criar projeto.");

      const { error: memberErr } = await supabase.from("project_members").insert({
        project_id: created.id,
        user_id: profile.id,
        discipline: discipline.trim() || "Geral",
        role: "owner",
      });
      if (memberErr) throw memberErr;

      await logResearchEvent(supabase, {
        project_id: created.id,
        user_id: profile.id,
        event_type: "project_created",
        stage: 1,
        payload: {
          education_level: created.education_level,
          discipline: discipline.trim() || "Geral",
        },
      });

      setProjects((prev) => [created, ...prev]);
      router.push(`/projects/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar projeto.");
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinProject(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setBusy(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data: projectId, error: joinErr } = await supabase.rpc(
        "join_project_by_code",
        {
          p_invite_code: inviteCode.trim(),
          p_discipline: joinDiscipline.trim() || "Colaborador",
        }
      );
      if (joinErr) throw joinErr;

      await logResearchEvent(supabase, {
        project_id: projectId as string,
        user_id: profile.id,
        event_type: "project_joined",
        payload: { discipline: joinDiscipline.trim() || "Colaborador" },
      });

      router.push(`/projects/${projectId as string}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Código de convite inválido ou não encontrado."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 font-bold text-white">
              I
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">Integra</h1>
              <p className="text-xs text-slate-500">
                {profile.full_name || profile.email} •{" "}
                <span className="font-mono text-teal-700">
                  {profile.pseudonym_code}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {profile.role === "researcher" && (
              <Link
                href="/researcher"
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                <Database className="h-3.5 w-3.5" />
                Painel Pesquisa
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleCreateProject}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex items-center gap-2 text-slate-900">
              <Plus className="h-5 w-5 text-teal-700" />
              <h2 className="text-base font-bold">Novo Projeto Integrador</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Inicie um guia colaborativo e convide colegas de outras disciplinas.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Título do Projeto
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Horta Automatizada Sustentável"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nível / Contexto de Ensino
                  </label>
                  <input
                    type="text"
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    placeholder="Ensino Médio, Superior..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Sua disciplina / área
                  </label>
                  <input
                    type="text"
                    required
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value)}
                    placeholder="Ex.: Física, Biologia, Computação"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
              >
                {busy ? "Criando..." : "Criar Projeto Integrador"}
              </button>
            </div>
          </form>

          <form
            onSubmit={handleJoinProject}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex items-center gap-2 text-slate-900">
              <KeyRound className="h-5 w-5 text-teal-700" />
              <h2 className="text-base font-bold">
                Entrar em Projeto de Colega (Coautoria)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Informe o código de convite compartilhado pelo grupo e sua disciplina.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Código de convite
                </label>
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Ex.: INT-A1B2C3"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Sua disciplina / área
                </label>
                <input
                  type="text"
                  required
                  value={joinDiscipline}
                  onChange={(e) => setJoinDiscipline(e.target.value)}
                  placeholder="Ex.: Química, Artes, Matemática"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl border border-teal-700 bg-white px-4 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-50 disabled:opacity-50"
              >
                {busy ? "Entrando..." : "Entrar como Coautor"}
              </button>
            </div>
          </form>
        </div>

        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Layers className="h-5 w-5 text-teal-700" />
              Seus Projetos Integradores
            </h2>
            <span className="text-xs text-slate-500">
              {projects.length} projeto(s)
            </span>
          </div>

          {projects.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Você ainda não participa de nenhum projeto. Crie o primeiro acima
              ou entre com um código de convite.
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => {
                const membership = memberships.find(
                  (m) => m.project_id === project.id
                );
                return (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-400 hover:shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-teal-800">
                          {project.group_code}
                        </span>
                        <span className="text-xs text-slate-500">
                          Etapa {project.current_stage}/5
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-teal-800">
                        {project.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {project.education_level}
                        {membership?.discipline
                          ? ` • Sua área: ${membership.discipline}`
                          : ""}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                        <Users className="h-3.5 w-3.5" />
                        {project.invite_code}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
                        Abrir
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
