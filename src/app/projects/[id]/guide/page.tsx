import { notFound } from "next/navigation";
import { requireAuthenticatedProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ApplicationGuideClient } from "@/components/guide/ApplicationGuideClient";
import type {
  Project,
  ProjectKitItem,
  ProjectMember,
  ProjectSection,
} from "@/types/domain";

export default async function ApplicationGuidePage({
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

  const [membersRes, sectionsRes, kitRes] = await Promise.all([
    supabase
      .from("project_members")
      .select(
        "project_id, user_id, discipline, role, joined_at, profile:profiles(id, full_name, pseudonym_code, email)"
      )
      .eq("project_id", id),
    supabase.from("project_sections").select("*").eq("project_id", id),
    supabase
      .from("project_kit_items")
      .select("*")
      .eq("project_id", id)
      .order("custom_name", { ascending: true }),
  ]);

  return (
    <ApplicationGuideClient
      userId={profile.id}
      project={project}
      members={(membersRes.data as unknown as ProjectMember[]) ?? []}
      sections={(sectionsRes.data as ProjectSection[]) ?? []}
      kitItems={(kitRes.data as ProjectKitItem[]) ?? []}
    />
  );
}
