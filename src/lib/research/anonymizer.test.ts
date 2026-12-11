import { describe, expect, it } from "vitest";
import {
  anonymizeRecord,
  buildPseudonymMaps,
  recordsToCsv,
} from "./anonymizer";

describe("anonymizer", () => {
  it("remove dados pessoais e substitui UUIDs por codigos anonimos", () => {
    const maps = buildPseudonymMaps(
      [{ id: "u-1", pseudonym_code: "DOCENTE_01" }],
      [{ id: "p-1", group_code: "GRUPO_01" }]
    );

    const anonymized = anonymizeRecord(
      {
        id: "evt-1",
        project_id: "p-1",
        user_id: "u-1",
        full_name: "Maria Silva",
        email: "maria@escola.gov.br",
        invite_code: "INT-123456",
        action: "adapted",
        justification: "Adaptei para o tempo de 2 aulas",
      },
      maps
    );

    expect(anonymized).not.toHaveProperty("full_name");
    expect(anonymized).not.toHaveProperty("email");
    expect(anonymized).not.toHaveProperty("invite_code");
    expect(anonymized.group_code).toBe("GRUPO_01");
    expect(anonymized.user_pseudonym).toBe("DOCENTE_01");
    expect(anonymized.action).toBe("adapted");
  });

  it("gera CSV escapando virgulas, aspas e objetos JSON", () => {
    const csv = recordsToCsv([
      {
        group_code: "GRUPO_01",
        note: 'Texto com "aspas", virgula',
        payload: { stage: 2 },
      },
    ]);

    expect(csv).toContain("group_code,note,payload");
    expect(csv).toContain('"Texto com ""aspas"", virgula"');
    expect(csv).toContain('"{""stage"":2}"');
  });
});
