import type { SupabaseClient } from "@supabase/supabase-js";
import type { ResearchEventInput } from "@/types/domain";

export async function logResearchEvent(
  supabase: SupabaseClient,
  event: ResearchEventInput
): Promise<void> {
  try {
    await supabase.from("research_events").insert({
      project_id: event.project_id ?? null,
      user_id: event.user_id ?? null,
      event_type: event.event_type,
      stage: event.stage ?? null,
      payload: event.payload ?? {},
    });
  } catch {
    // Telemetria nunca deve interromper o fluxo pedagógico do docente
  }
}
