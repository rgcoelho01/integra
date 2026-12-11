"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const TCLE_VERSION = "1.0-2026";

export default function TclePage() {
  const router = useRouter();
  const [institution, setInstitution] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    if (!agreed) return;
    setSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const now = new Date().toISOString();
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          tcle_accepted_at: now,
          tcle_version: TCLE_VERSION,
          institution: institution.trim(),
          updated_at: now,
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      await supabase.from("research_events").insert({
        user_id: user.id,
        event_type: "tcle_accepted",
        payload: {
          tcle_version: TCLE_VERSION,
          institution: institution.trim(),
        },
      });

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível registrar o consentimento."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-4 py-10">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Termo de Consentimento Livre e Esclarecido (TCLE)
            </h1>
            <p className="text-xs text-slate-500">
              Versão {TCLE_VERSION} • Pesquisa de Doutorado — Software Integra
            </p>
          </div>
        </div>

        <div className="mt-5 max-h-64 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          <p>
            Você está sendo convidado(a) a participar da validação em campo do
            software educacional <strong>Integra</strong>, voltado à formação e
            autonomia docente na implementação de Projetos Integradores na
            Cultura Maker com uso crítico de Inteligência Artificial.
          </p>
          <p>
            <strong>Dados coletados:</strong> durante o uso da plataforma, serão
            registrados eventos de navegação entre etapas, edições colaborativas
            nos blocos do projeto, marcações de inventário dos kits maker,
            interações com a IA mediadora, decisões críticas (aceitar, adaptar
            ou rejeitar sugestões) e roteiros exportados.
          </p>
          <p>
            <strong>Privacidade e pseudonimização:</strong> sua identidade real
            não será divulgada em nenhuma publicação científica. Nas análises e
            exportações da pesquisa, seu perfil será identificado exclusivamente
            por um código anônimo (ex.: <code>DOCENTE_01</code>).
          </p>
          <p>
            <strong>Participação voluntária:</strong> sua participação é
            totalmente voluntária e você pode interromper o uso ou solicitar a
            exclusão de seus dados a qualquer momento sem qualquer prejuízo.
          </p>
        </div>

        <form onSubmit={handleAccept} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Escola / Instituição (opcional)
            </label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Ex.: Escola Estadual..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>
              Li e compreendi as informações acima e concordo em participar da
              validação de pesquisa utilizando a plataforma Integra.
            </span>
          </label>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!agreed || saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? "Registrando aceite..." : "Concordar e continuar"}
          </button>
        </form>
      </div>
    </main>
  );
}
