import { requireAuthenticatedProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import type { Project } from "@/types/domain";

export default async function DashboardPage() {
  const { userId, profile } = await requireAuthenticatedProfile();
  const supabase = await createClient();

  const { data: memberships } = await supabase
    .from("project_members")
    .select("project_id, discipline, role")
    .eq("user_id", userId);

  const projectIds = (memberships ?? []).map((m) => m.project_id);

  let projects: Project[] = [];
  if (projectIds.length > 0) {
    const { data } = await supabase
      .from("projects")
      .select("*")
      .in("id", projectIds)
      .order("updated_at", { ascending: false });
    projects = (data as Project[]) ?? [];
  }

  return (
    <DashboardClient
      profile={profile}
      initialProjects={projects}
      memberships={memberships ?? []}
    />
  );
}
