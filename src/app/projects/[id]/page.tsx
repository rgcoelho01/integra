import { notFound } from "next/navigation";
import { requireAuthenticatedProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ProjectWorkspaceClient } from "@/components/workspace/ProjectWorkspaceClient";
import type {
  AICriticalActionRecord,
  AIMessageRecord,
  Project,
  ProjectKitItem,
  ProjectMember,
  ProjectSection,
  SectionComment,
} from "@/types/domain";

export default async function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { profile } = await requireAuthenticatedProfile();
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single<Project>();

  if (!project) {
    notFound();
  }

  const [
    membersRes,
    sectionsRes,
    commentsRes,
    kitRes,
    messagesRes,
    actionsRes,
  ] = await Promise.all([
    supabase
      .from("project_members")
      .select(
        "project_id, user_id, discipline, role, joined_at, profile:profiles(id, full_name, pseudonym_code, email)"
      )
      .eq("project_id", id),
    supabase.from("project_sections").select("*").eq("project_id", id),
    supabase
      .from("section_comments")
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("project_kit_items")
      .select("*")
      .eq("project_id", id)
      .order("custom_name", { ascending: true }),
    supabase
      .from("ai_messages")
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("ai_critical_actions")
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: true }),
  ]);

  const members = (membersRes.data as unknown as ProjectMember[]) ?? [];
  const memberNames: Record<string, string> = {};
  for (const m of members) {
    const p = Array.isArray(m.profile) ? m.profile[0] : m.profile;
    memberNames[m.user_id] = p?.full_name || p?.email || p?.pseudonym_code || "Docente";
  }

  const comments: SectionComment[] = (
    (commentsRes.data as SectionComment[]) ?? []
  ).map((c) => ({
    ...c,
    author_name: memberNames[c.author_id] || "Docente",
  }));

  return (
    <ProjectWorkspaceClient
      profile={profile}
      initialProject={project}
      members={members}
      memberNames={memberNames}
      initialSections={(sectionsRes.data as ProjectSection[]) ?? []}
      initialComments={comments}
      initialKitItems={(kitRes.data as ProjectKitItem[]) ?? []}
      initialMessages={(messagesRes.data as AIMessageRecord[]) ?? []}
      initialCriticalActions={
        (actionsRes.data as AICriticalActionRecord[]) ?? []
      }
    />
  );
}
