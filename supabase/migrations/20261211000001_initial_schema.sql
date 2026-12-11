-- ==============================================================================
-- INTEGRA — Schema Inicial do Banco de Dados (Supabase / PostgreSQL)
-- Produto educacional para Projetos Integradores Maker com IA Mediadora
-- ==============================================================================

-- Extensões
create extension if not exists "pgcrypto";

-- ==============================================================================
-- 1. PERFIS DE USUÁRIOS (Docentes e Pesquisadores) + TCLE
-- ==============================================================================
create sequence if not exists public.teacher_pseudonym_seq start 1;
create sequence if not exists public.project_group_seq start 1;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'teacher' check (role in ('teacher', 'researcher')),
  pseudonym_code text unique not null,
  institution text default '',
  tcle_accepted_at timestamptz,
  tcle_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==============================================================================
-- 2. PROJETOS INTEGRADORES E COAUTORIA
-- ==============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  group_code text unique not null,
  invite_code text unique not null,
  education_level text not null default 'Ensino Médio',
  current_stage int not null default 1 check (current_stage between 1 and 5),
  scaffolding_level text not null default 'alto' check (scaffolding_level in ('alto', 'medio', 'autonomo')),
  scaffolding_mode text not null default 'auto' check (scaffolding_mode in ('auto', 'manual_override')),
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  discipline text not null default '',
  role text not null default 'collaborator' check (role in ('owner', 'collaborator')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- ==============================================================================
-- 3. BLOCOS DAS 5 ETAPAS, REVISÕES (AUTORIA) E COMENTÁRIOS
-- ==============================================================================
create table if not exists public.project_sections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  stage int not null check (stage between 1 and 5),
  section_key text not null,
  content jsonb not null default '{}'::jsonb,
  version int not null default 1,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (project_id, stage, section_key)
);

create table if not exists public.section_revisions (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.project_sections (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  stage int not null check (stage between 1 and 5),
  section_key text not null,
  previous_content jsonb,
  new_content jsonb not null,
  author_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.section_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  stage int not null check (stage between 1 and 5),
  section_key text not null,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- ==============================================================================
-- 4. CATÁLOGO MODULAR DE KITS MAKER E INVENTÁRIO REAL DA ESCOLA
-- ==============================================================================
create table if not exists public.kit_modules (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  platform text not null,
  description text not null default '',
  is_system boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.kit_components (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.kit_modules (id) on delete cascade,
  name text not null,
  category text not null default 'geral',
  specs text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (module_id, name)
);

create table if not exists public.project_kit_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  component_id uuid references public.kit_components (id) on delete set null,
  module_slug text not null default 'custom',
  custom_name text not null,
  category text not null default 'geral',
  specs text not null default '',
  status text not null default 'working' check (status in ('working', 'broken', 'missing', 'not_used')),
  used_in_prototype boolean not null default false,
  notes text not null default '',
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ==============================================================================
-- 5. IA MEDIADORA COMPARTILHADA E AÇÕES CRÍTICAS DO DOCENTE
-- ==============================================================================
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  stage int not null check (stage between 1 and 5),
  sender_type text not null check (sender_type in ('teacher', 'ai')),
  author_id uuid references public.profiles (id) on delete set null,
  content text not null,
  scaffolding_level text not null check (scaffolding_level in ('alto', 'medio', 'autonomo')),
  provider text not null default '',
  model text not null default '',
  latency_ms int,
  prompt_version text not null default 'v1',
  created_at timestamptz not null default now()
);

create table if not exists public.ai_critical_actions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.ai_messages (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null check (action in ('accepted', 'adapted', 'rejected')),
  justification text not null default '',
  created_at timestamptz not null default now()
);

-- ==============================================================================
-- 6. TELEMETRIA DE PESQUISA (APPEND-ONLY) E SNAPSHOTS DE ROTEIRO
-- ==============================================================================
create table if not exists public.research_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  stage int,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.guide_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  exported_by uuid not null references public.profiles (id) on delete cascade,
  format text not null default 'print' check (format in ('pdf', 'print', 'markdown')),
  snapshot_json jsonb not null,
  created_at timestamptz not null default now()
);

-- ==============================================================================
-- 7. ÍNDICES
-- ==============================================================================
create index if not exists idx_project_members_user on public.project_members (user_id);
create index if not exists idx_project_sections_project on public.project_sections (project_id, stage);
create index if not exists idx_section_revisions_project on public.section_revisions (project_id, created_at desc);
create index if not exists idx_project_kit_items_project on public.project_kit_items (project_id, status);
create index if not exists idx_ai_messages_project_stage on public.ai_messages (project_id, stage, created_at);
create index if not exists idx_ai_critical_actions_project on public.ai_critical_actions (project_id, message_id);
create index if not exists idx_research_events_project on public.research_events (project_id, created_at);
create index if not exists idx_research_events_type on public.research_events (event_type, created_at);

-- ==============================================================================
-- 8. TRIGGERS E FUNÇÕES AUXILIARES
-- ==============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  seq_val bigint;
  pseudo text;
begin
  seq_val := nextval('public.teacher_pseudonym_seq');
  pseudo := 'DOCENTE_' || lpad(seq_val::text, 2, '0');

  insert into public.profiles (id, full_name, email, pseudonym_code)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    pseudo
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.generate_group_code()
returns text
language plpgsql
security definer set search_path = public
as $$
declare
  seq_val bigint;
begin
  seq_val := nextval('public.project_group_seq');
  return 'GRUPO_' || lpad(seq_val::text, 2, '0');
end;
$$;

create or replace function public.is_project_member(target_project_id uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1
    from public.project_members
    where project_id = target_project_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_researcher()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'researcher'
  );
$$;

-- Função segura para entrar em um projeto usando invite_code
create or replace function public.join_project_by_code(p_invite_code text, p_discipline text)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_project_id uuid;
begin
  select id into v_project_id
  from public.projects
  where upper(invite_code) = upper(trim(p_invite_code))
  limit 1;

  if v_project_id is null then
    raise exception 'Código de convite não encontrado.';
  end if;

  insert into public.project_members (project_id, user_id, discipline, role)
  values (v_project_id, auth.uid(), coalesce(trim(p_discipline), ''), 'collaborator')
  on conflict (project_id, user_id) do update
    set discipline = excluded.discipline;

  return v_project_id;
end;
$$;

-- ==============================================================================
-- 9. ROW LEVEL SECURITY (RLS)
-- ==============================================================================
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_sections enable row level security;
alter table public.section_revisions enable row level security;
alter table public.section_comments enable row level security;
alter table public.kit_modules enable row level security;
alter table public.kit_components enable row level security;
alter table public.project_kit_items enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_critical_actions enable row level security;
alter table public.research_events enable row level security;
alter table public.guide_snapshots enable row level security;

-- Profiles
create policy "profiles_select_own_or_coauthor_or_researcher" on public.profiles
  for select using (
    id = auth.uid()
    or public.is_researcher()
    or exists (
      select 1 from public.project_members pm1
      join public.project_members pm2 on pm1.project_id = pm2.project_id
      where pm1.user_id = auth.uid() and pm2.user_id = profiles.id
    )
  );

create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- Projects
create policy "projects_select_member_or_researcher" on public.projects
  for select using (
    public.is_project_member(id) or created_by = auth.uid() or public.is_researcher()
  );

create policy "projects_insert_authenticated" on public.projects
  for insert with check (auth.uid() = created_by);

create policy "projects_update_member" on public.projects
  for update using (public.is_project_member(id));

-- Project Members
create policy "project_members_select_member_or_researcher" on public.project_members
  for select using (
    public.is_project_member(project_id) or user_id = auth.uid() or public.is_researcher()
  );

create policy "project_members_insert_self" on public.project_members
  for insert with check (user_id = auth.uid());

create policy "project_members_update_self" on public.project_members
  for update using (user_id = auth.uid());

-- Project Sections
create policy "project_sections_select" on public.project_sections
  for select using (public.is_project_member(project_id) or public.is_researcher());

create policy "project_sections_write" on public.project_sections
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

-- Section Revisions (append-only for members)
create policy "section_revisions_select" on public.section_revisions
  for select using (public.is_project_member(project_id) or public.is_researcher());

create policy "section_revisions_insert" on public.section_revisions
  for insert with check (public.is_project_member(project_id));

-- Section Comments
create policy "section_comments_select" on public.section_comments
  for select using (public.is_project_member(project_id) or public.is_researcher());

create policy "section_comments_insert" on public.section_comments
  for insert with check (public.is_project_member(project_id) and author_id = auth.uid());

-- Kit Modules & Components (leitura global para autenticados)
create policy "kit_modules_select_auth" on public.kit_modules
  for select using (auth.uid() is not null);

create policy "kit_modules_insert_auth" on public.kit_modules
  for insert with check (auth.uid() is not null);

create policy "kit_components_select_auth" on public.kit_components
  for select using (auth.uid() is not null);

create policy "kit_components_insert_auth" on public.kit_components
  for insert with check (auth.uid() is not null);

-- Project Kit Items
create policy "project_kit_items_select" on public.project_kit_items
  for select using (public.is_project_member(project_id) or public.is_researcher());

create policy "project_kit_items_write" on public.project_kit_items
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

-- AI Messages
create policy "ai_messages_select" on public.ai_messages
  for select using (public.is_project_member(project_id) or public.is_researcher());

create policy "ai_messages_insert" on public.ai_messages
  for insert with check (public.is_project_member(project_id));

-- AI Critical Actions
create policy "ai_critical_actions_select" on public.ai_critical_actions
  for select using (public.is_project_member(project_id) or public.is_researcher());

create policy "ai_critical_actions_insert" on public.ai_critical_actions
  for insert with check (public.is_project_member(project_id) and user_id = auth.uid());

-- Research Events (append-only)
create policy "research_events_select_researcher" on public.research_events
  for select using (public.is_researcher() or user_id = auth.uid());

create policy "research_events_insert_auth" on public.research_events
  for insert with check (auth.uid() is not null);

-- Guide Snapshots
create policy "guide_snapshots_select" on public.guide_snapshots
  for select using (public.is_project_member(project_id) or public.is_researcher());

create policy "guide_snapshots_insert" on public.guide_snapshots
  for insert with check (public.is_project_member(project_id) and exported_by = auth.uid());

-- ==============================================================================
-- 10. HABILITAR SUPABASE REALTIME NAS TABELAS COLABORATIVAS
-- ==============================================================================
do $$
begin
  alter publication supabase_realtime add table public.project_sections;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.section_comments;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.project_kit_items;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.ai_messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.ai_critical_actions;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.projects;
exception when duplicate_object then null;
end $$;
