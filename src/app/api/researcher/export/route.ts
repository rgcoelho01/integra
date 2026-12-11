import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  anonymizeRecord,
  buildPseudonymMaps,
  recordsToCsv,
} from "@/lib/research/anonymizer";
import type { Profile } from "@/types/domain";

export const runtime = "nodejs";

const ALLOWED_DATASETS = [
  "projects",
  "project_members",
  "section_revisions",
  "project_kit_items",
  "ai_messages",
  "ai_critical_actions",
  "research_events",
  "guide_snapshots",
] as const;

type DatasetName = (typeof ALLOWED_DATASETS)[number];

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  if (!profile || profile.role !== "researcher") {
    return NextResponse.json(
      { error: "Acesso restrito ao pesquisador." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") ?? "json";
  const datasetParam = searchParams.get("dataset") as DatasetName | null;

  const [
    profilesRes,
    projectsRes,
    membersRes,
    revisionsRes,
    kitRes,
    messagesRes,
    actionsRes,
    eventsRes,
    snapshotsRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, pseudonym_code, role, institution, tcle_accepted_at, tcle_version, created_at"),
    supabase.from("projects").select("*"),
    supabase.from("project_members").select("*"),
    supabase.from("section_revisions").select("*"),
    supabase.from("project_kit_items").select("*"),
    supabase.from("ai_messages").select("*"),
    supabase.from("ai_critical_actions").select("*"),
    supabase.from("research_events").select("*"),
    supabase.from("guide_snapshots").select("*"),
  ]);

  const maps = buildPseudonymMaps(
    (profilesRes.data ?? []) as { id: string; pseudonym_code: string }[],
    (projectsRes.data ?? []) as { id: string; group_code: string }[]
  );

  const datasets: Record<DatasetName, Record<string, unknown>[]> = {
    projects: (projectsRes.data ?? []).map((r) => anonymizeRecord(r, maps)),
    project_members: (membersRes.data ?? []).map((r) => anonymizeRecord(r, maps)),
    section_revisions: (revisionsRes.data ?? []).map((r) =>
      anonymizeRecord(r, maps)
    ),
    project_kit_items: (kitRes.data ?? []).map((r) => anonymizeRecord(r, maps)),
    ai_messages: (messagesRes.data ?? []).map((r) => anonymizeRecord(r, maps)),
    ai_critical_actions: (actionsRes.data ?? []).map((r) =>
      anonymizeRecord(r, maps)
    ),
    research_events: (eventsRes.data ?? []).map((r) => anonymizeRecord(r, maps)),
    guide_snapshots: (snapshotsRes.data ?? []).map((r) =>
      anonymizeRecord(r, maps)
    ),
  };

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "csv") {
    const target: DatasetName =
      datasetParam && ALLOWED_DATASETS.includes(datasetParam)
        ? datasetParam
        : "research_events";

    const csv = recordsToCsv(datasets[target]);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="integra-${target}-${stamp}.csv"`,
      },
    });
  }

  const bundle = {
    exported_at: new Date().toISOString(),
    pseudonymized: true,
    participants_summary: (profilesRes.data ?? []).map((p) => ({
      pseudonym_code: p.pseudonym_code,
      role: p.role,
      institution: p.institution,
      tcle_accepted_at: p.tcle_accepted_at,
      tcle_version: p.tcle_version,
    })),
    datasets,
  };

  return new Response(JSON.stringify(bundle, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="integra-pesquisa-completo-${stamp}.json"`,
    },
  });
}
