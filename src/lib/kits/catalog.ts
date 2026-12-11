import arduinoEstadual from "../../../data/kits/arduino-estadual.json";
import esp32Iot from "../../../data/kits/esp32-iot.json";
import lowTechGeral from "../../../data/kits/low-tech-geral.json";
import type { KitModuleCatalog, ProjectKitItem } from "@/types/domain";

export const BUILTIN_KIT_CATALOGS: KitModuleCatalog[] = [
  arduinoEstadual as KitModuleCatalog,
  esp32Iot as KitModuleCatalog,
  lowTechGeral as KitModuleCatalog,
];

export function getKitCatalogBySlug(slug: string): KitModuleCatalog | undefined {
  return BUILTIN_KIT_CATALOGS.find((kit) => kit.slug === slug);
}

/**
 * Filtra apenas os componentes marcados como funcionais na escola.
 * Este resumo é injetado no contexto da IA mediadora para impedir
 * sugestões com peças quebradas ou inexistentes.
 */
export function getWorkingKitSummary(items: ProjectKitItem[]): {
  working: ProjectKitItem[];
  unavailable: ProjectKitItem[];
  promptBlock: string;
} {
  const working = items.filter((item) => item.status === "working");
  const unavailable = items.filter(
    (item) => item.status === "broken" || item.status === "missing"
  );

  if (items.length === 0) {
    return {
      working,
      unavailable,
      promptBlock:
        "Nenhum componente de kit foi mapeado ainda neste projeto. Pergunte ao grupo quais placas e sensores existem e funcionam na escola antes de propor detalhes técnicos.",
    };
  }

  const workingLines =
    working.length > 0
      ? working
          .map(
            (i) =>
              `- ${i.custom_name} [${i.module_slug}]${
                i.used_in_prototype ? " (selecionado para o protótipo)" : ""
              }${i.specs ? ` — ${i.specs}` : ""}`
          )
          .join("\n")
      : "- Nenhum componente marcado como funcionando no momento.";

  const unavailableLines =
    unavailable.length > 0
      ? unavailable
          .map(
            (i) =>
              `- ${i.custom_name} (${
                i.status === "broken" ? "QUEBRADO" : "INDISPONÍVEL"
              })`
          )
          .join("\n")
      : "";

  const promptBlock = [
    "COMPONENTES FUNCIONAIS DISPONÍVEIS NA ESCOLA (USE APENAS ESTES):",
    workingLines,
    unavailableLines
      ? `\nCOMPONENTES QUEBRADOS OU INDISPONÍVEIS (NÃO SUGERIR):\n${unavailableLines}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  return { working, unavailable, promptBlock };
}
