import Link from "next/link";
import {
  Cpu,
  Users,
  Sparkles,
  FileText,
  ShieldCheck,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function HomePage() {
  const configured = isSupabaseConfigured();

  return (
    <main className="min-h-screen bg-gradient-to-b from-teal-50/70 via-slate-50 to-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 font-bold text-white shadow-sm">
            I
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Integra
            </span>
            <p className="text-xs text-slate-500">
              Projetos Integradores Maker + IA Crítica
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-teal-800"
          >
            Entrar
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16 pt-12 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
          Construcionismo (Papert) • Cultura Maker • Autonomia Docente
        </span>
        <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Planeje Projetos Integradores Maker com{" "}
          <span className="text-teal-700">autonomia crítica</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
          Um guia didático colaborativo em 5 etapas onde docentes de diferentes
          disciplinas coautoram projetos usando os kits reais da escola (Arduino,
          ESP32 ou low-tech), com uma IA mediadora de andaime progressivo que
          provoca em vez de substituir sua autoria.
        </p>

        {!configured && (
          <div className="mx-auto mt-6 max-w-2xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-left text-sm text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">
                  Ambiente Supabase ainda não configurado
                </p>
                <p className="mt-1 text-amber-800">
                  Copie <code className="rounded bg-amber-100 px-1">.env.example</code>{" "}
                  para <code className="rounded bg-amber-100 px-1">.env.local</code>,
                  preencha as chaves do Supabase e aplique a migration SQL em{" "}
                  <code className="rounded bg-amber-100 px-1">
                    supabase/migrations/
                  </code>{" "}
                  para habilitar login e persistência.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            Começar um Projeto Integrador
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Ir para meus projetos
          </Link>
        </div>

        <div className="mt-14 grid gap-5 text-left sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard
            icon={<Users className="h-5 w-5 text-teal-700" />}
            title="Coautoria em Tempo Real"
            description="Professores de várias disciplinas constroem juntos o mesmo projeto, com presença ao vivo, comentários e chat compartilhado."
          />
          <FeatureCard
            icon={<Sparkles className="h-5 w-5 text-teal-700" />}
            title="IA Mediadora com Scaffolding"
            description="Suporte progressivo e visível (Alto → Médio → Autônomo) com ações explícitas de aceitar, adaptar ou rejeitar sugestões."
          />
          <FeatureCard
            icon={<Cpu className="h-5 w-5 text-teal-700" />}
            title="Kits Modulares e Reais"
            description="Catálogos de Arduino, ESP32 e materiais gerais onde você marca o que realmente existe e funciona na escola."
          />
          <FeatureCard
            icon={<FileText className="h-5 w-5 text-teal-700" />}
            title="Roteiro Pronto + Offline (PWA)"
            description="Ao concluir as 5 etapas, exporte um Roteiro de Aplicação em PDF e consulte offline diretamente na sala de aula."
          />
          <FeatureCard
            icon={<ShieldCheck className="h-5 w-5 text-teal-700" />}
            title="Privacidade e Pesquisa"
            description="Camada de IA desacoplada (compatível com Ollama local no Mac Mini), aceite de TCLE e exportação pseudonimizada."
          />
        </div>
      </section>
    </main>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50">
        {icon}
      </div>
      <h2 className="mt-3 text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
        {description}
      </p>
    </div>
  );
}
