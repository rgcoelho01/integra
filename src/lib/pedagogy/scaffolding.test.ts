import { describe, expect, it } from "vitest";
import {
  buildMediatorSystemPrompt,
  computeProgressiveScaffolding,
} from "./scaffolding";
import type { ProjectKitItem } from "@/types/domain";

describe("computeProgressiveScaffolding", () => {
  it("inicia em nivel alto nas primeiras etapas sem acoes criticas", () => {
    expect(
      computeProgressiveScaffolding({
        stage: 1,
        completedSectionsCount: 0,
        criticalAdaptOrRejectCount: 0,
      })
    ).toBe("alto");
  });

  it("evolui para nivel medio ao chegar na etapa 3 ou demonstrar autoria", () => {
    expect(
      computeProgressiveScaffolding({
        stage: 3,
        completedSectionsCount: 1,
        criticalAdaptOrRejectCount: 0,
      })
    ).toBe("medio");
  });

  it("atinge nivel autonomo na etapa 5 ou com forte postura critica e autoria", () => {
    expect(
      computeProgressiveScaffolding({
        stage: 5,
        completedSectionsCount: 2,
        criticalAdaptOrRejectCount: 1,
      })
    ).toBe("autonomo");

    expect(
      computeProgressiveScaffolding({
        stage: 3,
        completedSectionsCount: 3,
        criticalAdaptOrRejectCount: 2,
      })
    ).toBe("autonomo");
  });
});

describe("buildMediatorSystemPrompt", () => {
  it("injeta apenas itens funcionais e explicita itens quebrados como proibidos", () => {
    const kitItems: ProjectKitItem[] = [
      {
        id: "1",
        project_id: "p1",
        component_id: null,
        module_slug: "arduino-estadual",
        custom_name: "Sensor Ultrassonico HC-SR04",
        category: "sensor",
        specs: "2cm a 400cm",
        status: "working",
        used_in_prototype: true,
        notes: "",
        updated_by: null,
        updated_at: new Date().toISOString(),
      },
      {
        id: "2",
        project_id: "p1",
        component_id: null,
        module_slug: "arduino-estadual",
        custom_name: "Sensor DHT11",
        category: "sensor",
        specs: "Temp e umidade",
        status: "broken",
        used_in_prototype: false,
        notes: "",
        updated_by: null,
        updated_at: new Date().toISOString(),
      },
    ];

    const prompt = buildMediatorSystemPrompt({
      projectTitle: "Horta Inteligente",
      educationLevel: "Ensino Médio",
      stage: 3,
      scaffoldingLevel: "medio",
      sections: [],
      kitItems,
    });

    expect(prompt).toContain("Sensor Ultrassonico HC-SR04");
    expect(prompt).toContain("Sensor DHT11 (QUEBRADO)");
    expect(prompt).toContain("NÍVEL DE ANDAIME ATUAL: MÉDIO");
    expect(prompt).toContain("JAMAIS sugira componentes marcados como QUEBRADOS");
  });
});
