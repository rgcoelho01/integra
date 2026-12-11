export type UserRole = "teacher" | "researcher";

export type ScaffoldingLevel = "alto" | "medio" | "autonomo";
export type ScaffoldingMode = "auto" | "manual_override";

export type StageNumber = 1 | 2 | 3 | 4 | 5;

export type KitItemStatus = "working" | "broken" | "missing" | "not_used";

export type CriticalActionType = "accepted" | "adapted" | "rejected";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  pseudonym_code: string;
  institution: string;
  tcle_accepted_at: string | null;
  tcle_version: string | null;
}

export interface Project {
  id: string;
  title: string;
  group_code: string;
  invite_code: string;
  education_level: string;
  current_stage: StageNumber;
  scaffolding_level: ScaffoldingLevel;
  scaffolding_mode: ScaffoldingMode;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  project_id: string;
  user_id: string;
  discipline: string;
  role: "owner" | "collaborator";
  joined_at: string;
  profile?: Pick<Profile, "id" | "full_name" | "pseudonym_code" | "email">;
}

export interface ProjectSection {
  id: string;
  project_id: string;
  stage: StageNumber;
  section_key: string;
  content: Record<string, string>;
  version: number;
  updated_by: string | null;
  updated_at: string;
}

export interface SectionComment {
  id: string;
  project_id: string;
  stage: StageNumber;
  section_key: string;
  author_id: string;
  body: string;
  created_at: string;
  author_name?: string;
}

export interface KitComponentSpec {
  name: string;
  category: string;
  specs: string;
  notes?: string;
}

export interface KitModuleCatalog {
  slug: string;
  name: string;
  platform: string;
  description: string;
  components: KitComponentSpec[];
}

export interface ProjectKitItem {
  id: string;
  project_id: string;
  component_id: string | null;
  module_slug: string;
  custom_name: string;
  category: string;
  specs: string;
  status: KitItemStatus;
  used_in_prototype: boolean;
  notes: string;
  updated_by: string | null;
  updated_at: string;
}

export interface AIMessageRecord {
  id: string;
  project_id: string;
  stage: StageNumber;
  sender_type: "teacher" | "ai";
  author_id: string | null;
  content: string;
  scaffolding_level: ScaffoldingLevel;
  provider: string;
  model: string;
  latency_ms: number | null;
  prompt_version: string;
  created_at: string;
}

export interface AICriticalActionRecord {
  id: string;
  message_id: string;
  project_id: string;
  user_id: string;
  action: CriticalActionType;
  justification: string;
  created_at: string;
}

export interface ResearchEventInput {
  project_id?: string | null;
  user_id?: string | null;
  event_type: string;
  stage?: StageNumber | null;
  payload?: Record<string, unknown>;
}
