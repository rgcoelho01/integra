import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Profile } from "@/types/domain";

export const CURRENT_TCLE_VERSION = "1.0-2026";

export async function requireAuthenticatedProfile(options?: {
  allowWithoutTcle?: boolean;
}): Promise<{ userId: string; profile: Profile }> {
  if (!isSupabaseConfigured()) {
    redirect("/");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  if (!profile) {
    redirect("/login");
  }

  if (!options?.allowWithoutTcle && !profile.tcle_accepted_at) {
    redirect("/tcle");
  }

  return { userId: user.id, profile };
}
