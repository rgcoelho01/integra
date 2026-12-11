import type {
  ProjectKitItem,
  ProjectSection,
  ScaffoldingLevel,
  StageNumber,
} from "@/types/domain";
import { getStageDefinition } from "@/lib/pedagogy/stages";
import { getWorkingKitSummary } from "@/lib/kits/catalog";

export const PROMPT_VERSION = "v1.0-papert-maker";

export interface ScaffoldingMetadata {
  level: ScaffoldingLevel;
  label: string;
  description: string;
  badgeColor: string;
}

export const SCAFFOLDING_INFO: Record<ScaffoldingLevel, ScaffoldingMetadata> = {
  alto: {
    level: "alto",
    label: "Andaime Alto (Estruturado)",
    description:
      "A IA oferece exemplos concretos, caminhos iniciais e perguntas guiadas para apoiar os primeiros passos do grupo.",
    badgeColor: "border-sky-300 bg-sky-50 text-sky-900",
  },
  medio: {
    level: "medio",
    label: "Andaime Médio (Provocativo)",
    description:
      "A IA reduz sugestões prontas e prioriza perguntas críticas, trade-offs e alternativas para o grupo decidir.",
    badgeColor: "border-amber-300 bg-amber-50 text-amber-900",
  },
  autonomo: {
    level: "autonomo",
    label: "Nível Autônomo (Parceiro Crítico)",
    description:
      "O grupo lidera as decisões; a IA atua apenas como revisora crítica pontual, apontando riscos, vieses e lacunas.",
    badgeColor: "border-emerald-300 bg-emerald-50 text-emerald-900",
  },
};

/**
 * Calcula progressivamente o nível de scaffolding com base no avanço
 * das etapas e nos sinais de autoria/postura crítica do grupo.
 */
export function computeProgressiveScaffolding(input: {
  stage: StageNumber;
  completedSectionsCount: number;
  criticalAdaptOrRejectCount: number;
}): ScaffoldingLevel {
  const score =
    input.stage +
    Math.min(input.completedSectionsCount, 4) * 0.6 +
    Math.min(input.criticalAdaptOrRejectCount, 4) * 0.5;

  if (score >= 5.5 || input.stage >= 5) {
    return "autonomo";
  }
  if (score >= 3.2 || input.stage >= 3) {
    return "medio";
  }
  return "alto";
}

export function buildMediatorSystemPrompt(params: {
  projectTitle: string;
  educationLevel: string;
  stage: StageNumber;
  scaffoldingLevel: ScaffoldingLevel;
  sections: ProjectSection[];
  kitItems: ProjectKitItem[];
}): string {
  const stageDef = getStageDefinition(params.stage);
  const kitSummary = getWorkingKitSummary(params.kitItems);

  const stageGuidelines: Record<ScaffoldingLevel, string> = {
    alto: [
      "NÍVEL DE ANDAIME ATUAL: ALTO (Estruturado).",
      "- Ofereça 2 opções breves e concretas quando o docente pedir ajuda, explicando os prós e contras de cada uma.",
      "- Sempre termine com 1 ou 2 perguntas abertas para que os docentes adaptem a ideia à realidade da escola.",
      "- Nunca entregue um plano de aula inteiro pronto de uma só vez; construa em diálogo.",
    ].join("\n"),
    medio: [
      "NÍVEL DE ANDAIME ATUAL: MÉDIO (Provocativo).",
      "- Evite dar soluções prontas; devolva provocações socráticas, critérios de comparação e perguntas sobre a turma.",
      "- Convide o grupo a justificar suas escolhas pedagógicas e técnicas.",
      "- Destaque possíveis limitações ou vieses de qualquer sugestão que você fizer.",
    ].join("\n"),
    autonomo: [
      "NÍVEL DE ANDAIME ATUAL: AUTÔNOMO (Parceiro Crítico).",
      "- Seja conciso e objetivo: reconheça a autoria do grupo e aponte apenas lacunas, riscos de execução, vieses ou perguntas de depuração (debugging).",
      "- Não reescreva o texto dos professores sem pedido explícito; atue como revisor crítico entre pares.",
    ].join("\n"),
  };

  const filledContext = params.sections
    .map((sec) => {
      const pairs = Object.entries(sec.content ?? {})
        .filter(([, v]) => Boolean(v && v.trim()))
        .map(([k, v]) => `  - ${k}: ${v.trim()}`);
      if (pairs.length === 0) return null;
      return `Etapa ${sec.stage} (${sec.section_key}):\n${pairs.join("\n")}`;
    })
    .filter(Boolean)
    .join("\n\n");

  return [
    "Você é a IA Mediadora do software educacional INTEGRA.",
    "Sua missão é apoiar a FORMAÇÃO E AUTONOMIA DOCENTE no planejamento de Projetos Integradores Maker com base no Construcionismo (Seymour Papert) e na Cultura Maker.",
    "Responda sempre em Português do Brasil, de forma respeitosa, clara e estruturada.",
    "",
    "PRINCÍPIOS INEGOCIÁVEIS:",
    "1. Promova o USO CRÍTICO DE IA PELO DOCENTE: estimule os professores a questionar, adaptar ou rejeitar suas sugestões, lembrando que a autoria pedagógica é deles.",
    "2. Valorize o erro e a depuração (debugging de Papert) como parte central da aprendizagem.",
    "3. Respeite estritamente o inventário real da escola listado abaixo. JAMAIS sugira componentes marcados como QUEBRADOS ou INDISPONÍVEIS.",
    "4. Não assuma BNCC obrigatoriamente; respeite o nível de ensino, as disciplinas e os valores escolhidos pelo grupo.",
    "",
    stageGuidelines[params.scaffoldingLevel],
    "",
    `PROJETO ATUAL: "${params.projectTitle}" (${params.educationLevel})`,
    `ETAPA ATUAL: ${stageDef.title}`,
    `PRINCÍPIO DA ETAPA: ${stageDef.papertPrinciple}`,
    "",
    kitSummary.promptBlock,
    "",
    filledContext
      ? `REGISTROS ATUAIS DO GRUPO NO PROJETO:\n${filledContext}`
      : "O grupo ainda está começando a preencher os blocos do projeto.",
  ].join("\n");
}
