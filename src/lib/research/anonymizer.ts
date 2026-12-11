export interface PseudonymMaps {
  users: Map<string, string>;
  projects: Map<string, string>;
}

export function buildPseudonymMaps(
  profiles: { id: string; pseudonym_code: string }[],
  projects: { id: string; group_code: string }[]
): PseudonymMaps {
  const users = new Map<string, string>();
  for (const p of profiles) {
    users.set(p.id, p.pseudonym_code);
  }
  const projectMap = new Map<string, string>();
  for (const proj of projects) {
    projectMap.set(proj.id, proj.group_code);
  }
  return { users, projects: projectMap };
}

/**
 * Remove campos identificáveis (email, full_name) e troca UUIDs de
 * usuário/projeto pelos códigos anônimos (DOCENTE_XX / GRUPO_XX).
 */
export function anonymizeRecord<T extends Record<string, unknown>>(
  record: T,
  maps: PseudonymMaps
): Record<string, unknown> {
  const out: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(record)) {
    if (key === "email" || key === "full_name" || key === "invite_code") {
      continue;
    }

    if (
      (key === "user_id" ||
        key === "author_id" ||
        key === "updated_by" ||
        key === "created_by" ||
        key === "exported_by") &&
      typeof value === "string"
    ) {
      out[key.replace(/_id$|_by$/, "_pseudonym")] =
        maps.users.get(value) ?? "DOCENTE_DESCONHECIDO";
      continue;
    }

    if (key === "project_id" && typeof value === "string") {
      out["group_code"] = maps.projects.get(value) ?? "GRUPO_DESCONHECIDO";
      continue;
    }

    out[key] = value;
  }

  return out;
}

export function recordsToCsv(records: Record<string, unknown>[]): string {
  if (records.length === 0) return "";

  const headers = Array.from(
    records.reduce((set, rec) => {
      Object.keys(rec).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );

  const escapeCell = (val: unknown): string => {
    if (val === null || val === undefined) return "";
    const str = typeof val === "object" ? JSON.stringify(val) : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(","),
    ...records.map((row) => headers.map((h) => escapeCell(row[h])).join(",")),
  ];

  return lines.join("\n");
}
