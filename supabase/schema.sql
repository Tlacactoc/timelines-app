-- =============================================================
-- HISTORICAL TIMELINES — Complete Schema
-- Run once in a fresh Supabase project via the SQL Editor.
-- =============================================================

-- =============================================================
-- 0. HELPERS
-- =============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Enum types (safe to re-run)
do $$ begin
  create type public.collaborator_role as enum ('viewer', 'editor', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.criteria_type as enum ('thematic', 'geographic', 'filter', 'classification', 'evaluation');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.event_category as enum ('political','cultural','scientific','military','economic','religious','social','artistic');
exception when duplicate_object then null; end $$;


-- =============================================================
-- 1. PROFILES (usuarios)
-- Linked 1:1 to auth.users — auto-created on signup.
-- =============================================================
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  username      text unique not null,
  display_name  text,
  avatar_url    text,
  bio           text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create or replace trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'username',
      split_part(new.email, '@', 1) || '_' || substr(new.id::text, 1, 4)
    ),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- =============================================================
-- 2. LABELS (etiquetas)
-- Shared tags that can be attached to timelines and events.
-- =============================================================
create table if not exists public.labels (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  color       text not null default '#6366f1',
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists labels_created_by_idx on public.labels(created_by);


-- =============================================================
-- 3. CRITERIA (criterios)
-- Axes for classifying or filtering timelines (geographic,
-- thematic, etc.). A timeline can have many criteria with values.
-- =============================================================
create table if not exists public.criteria (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  type        public.criteria_type not null default 'thematic',
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create or replace trigger criteria_updated_at
  before update on public.criteria
  for each row execute function public.set_updated_at();

create index if not exists criteria_type_idx on public.criteria(type);


-- =============================================================
-- 4. TIMELINES
-- =============================================================
create table if not exists public.timelines (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid references public.profiles(id) on delete set null,
  title           text not null,
  description     text,
  period_start    integer not null,
  period_end      integer not null,
  cover_image_url text,
  is_public       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create or replace trigger timelines_updated_at
  before update on public.timelines
  for each row execute function public.set_updated_at();

create index if not exists timelines_owner_id_idx  on public.timelines(owner_id);
create index if not exists timelines_is_public_idx on public.timelines(is_public);


-- =============================================================
-- 5. EVENTS (eventos)
-- =============================================================
create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  timeline_id  uuid not null references public.timelines(id) on delete cascade,
  title        text not null,
  description  text,
  year         integer not null,
  date         text,
  category     public.event_category,
  importance   smallint not null default 3 check (importance between 1 and 5),
  image_url    text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create or replace trigger events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

create index if not exists events_timeline_id_idx on public.events(timeline_id);
create index if not exists events_year_idx        on public.events(year);


-- =============================================================
-- 6. COLLABORATORS
-- Users with access to a private timeline beyond its owner.
-- Role hierarchy: viewer < editor < admin
-- A row is considered "pending" while accepted_at is null.
-- =============================================================
create table if not exists public.collaborators (
  id           uuid primary key default gen_random_uuid(),
  timeline_id  uuid not null references public.timelines(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  role         public.collaborator_role not null default 'viewer',
  invited_by   uuid references public.profiles(id) on delete set null,
  accepted_at  timestamptz,
  created_at   timestamptz not null default now(),
  unique (timeline_id, user_id)
);

create index if not exists collaborators_user_id_idx     on public.collaborators(user_id);
create index if not exists collaborators_timeline_id_idx on public.collaborators(timeline_id);


-- =============================================================
-- 7. JUNCTION TABLES
-- =============================================================

-- timelines ↔ labels
create table if not exists public.timeline_labels (
  timeline_id  uuid not null references public.timelines(id) on delete cascade,
  label_id     uuid not null references public.labels(id)    on delete cascade,
  primary key (timeline_id, label_id)
);

-- events ↔ labels
create table if not exists public.event_labels (
  event_id   uuid not null references public.events(id) on delete cascade,
  label_id   uuid not null references public.labels(id) on delete cascade,
  primary key (event_id, label_id)
);

-- timelines ↔ criteria  (stores an optional free-text value per pair)
create table if not exists public.timeline_criteria (
  timeline_id  uuid not null references public.timelines(id) on delete cascade,
  criteria_id  uuid not null references public.criteria(id)  on delete cascade,
  value        text,
  primary key (timeline_id, criteria_id)
);


-- =============================================================
-- 8. ROW LEVEL SECURITY
-- =============================================================

-- Helper: returns true when the calling user has at least min_role
-- on the given timeline (must have accepted the invitation).
create or replace function public.has_timeline_access(
  tid      uuid,
  min_role text    -- 'viewer' | 'editor' | 'admin'
) returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.collaborators
    where timeline_id = tid
      and user_id     = auth.uid()
      and accepted_at is not null
      and case min_role
            when 'viewer' then true
            when 'editor' then role in ('editor','admin')
            when 'admin'  then role = 'admin'
            else false
          end
  );
$$;

-- ---- PROFILES ----
alter table public.profiles enable row level security;

create policy "profiles: anyone can read"
  on public.profiles for select using (true);

create policy "profiles: owner updates own row"
  on public.profiles for update using (auth.uid() = id);

-- ---- LABELS ----
alter table public.labels enable row level security;

create policy "labels: anyone can read"
  on public.labels for select using (true);

create policy "labels: authenticated users can create"
  on public.labels for insert with check (auth.uid() is not null);

create policy "labels: creator can update"
  on public.labels for update using (auth.uid() = created_by);

create policy "labels: creator can delete"
  on public.labels for delete using (auth.uid() = created_by);

-- ---- CRITERIA ----
alter table public.criteria enable row level security;

create policy "criteria: anyone can read"
  on public.criteria for select using (true);

create policy "criteria: authenticated users can create"
  on public.criteria for insert with check (auth.uid() is not null);

create policy "criteria: creator can update"
  on public.criteria for update using (auth.uid() = created_by);

create policy "criteria: creator can delete"
  on public.criteria for delete using (auth.uid() = created_by);

-- ---- TIMELINES ----
alter table public.timelines enable row level security;

create policy "timelines: read public or own or shared"
  on public.timelines for select using (
    is_public
    or owner_id = auth.uid()
    or public.has_timeline_access(id, 'viewer')
  );

create policy "timelines: owner can create"
  on public.timelines for insert with check (auth.uid() = owner_id);

create policy "timelines: owner or admin can update"
  on public.timelines for update using (
    owner_id = auth.uid()
    or public.has_timeline_access(id, 'admin')
  );

create policy "timelines: only owner can delete"
  on public.timelines for delete using (owner_id = auth.uid());

-- ---- EVENTS ----
alter table public.events enable row level security;

create policy "events: readable when parent timeline is accessible"
  on public.events for select using (
    exists (
      select 1 from public.timelines t
      where t.id = timeline_id
        and (t.is_public or t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'viewer'))
    )
  );

create policy "events: editor or owner can insert"
  on public.events for insert with check (
    exists (
      select 1 from public.timelines t
      where t.id = timeline_id
        and (t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'editor'))
    )
  );

create policy "events: editor or owner can update"
  on public.events for update using (
    exists (
      select 1 from public.timelines t
      where t.id = timeline_id
        and (t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'editor'))
    )
  );

create policy "events: editor or owner can delete"
  on public.events for delete using (
    exists (
      select 1 from public.timelines t
      where t.id = timeline_id
        and (t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'editor'))
    )
  );

-- ---- COLLABORATORS ----
alter table public.collaborators enable row level security;

create policy "collaborators: owner, admins, and self can read"
  on public.collaborators for select using (
    user_id = auth.uid()
    or exists (select 1 from public.timelines t where t.id = timeline_id and t.owner_id = auth.uid())
    or public.has_timeline_access(timeline_id, 'admin')
  );

create policy "collaborators: owner or admin can invite"
  on public.collaborators for insert with check (
    exists (select 1 from public.timelines t where t.id = timeline_id and t.owner_id = auth.uid())
    or public.has_timeline_access(timeline_id, 'admin')
  );

create policy "collaborators: owner or admin can change role"
  on public.collaborators for update using (
    exists (select 1 from public.timelines t where t.id = timeline_id and t.owner_id = auth.uid())
    or public.has_timeline_access(timeline_id, 'admin')
  );

create policy "collaborators: owner, admin, or self can remove"
  on public.collaborators for delete using (
    user_id = auth.uid()
    or exists (select 1 from public.timelines t where t.id = timeline_id and t.owner_id = auth.uid())
    or public.has_timeline_access(timeline_id, 'admin')
  );

-- ---- JUNCTION TABLES ----
alter table public.timeline_labels  enable row level security;
alter table public.event_labels     enable row level security;
alter table public.timeline_criteria enable row level security;

create policy "timeline_labels: read when timeline accessible"
  on public.timeline_labels for select using (
    exists (
      select 1 from public.timelines t where t.id = timeline_id
        and (t.is_public or t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'viewer'))
    )
  );
create policy "timeline_labels: editor can manage"
  on public.timeline_labels for all using (
    exists (
      select 1 from public.timelines t where t.id = timeline_id
        and (t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'editor'))
    )
  );

create policy "event_labels: read when timeline accessible"
  on public.event_labels for select using (
    exists (
      select 1 from public.events e
      join public.timelines t on t.id = e.timeline_id
      where e.id = event_id
        and (t.is_public or t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'viewer'))
    )
  );
create policy "event_labels: editor can manage"
  on public.event_labels for all using (
    exists (
      select 1 from public.events e
      join public.timelines t on t.id = e.timeline_id
      where e.id = event_id
        and (t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'editor'))
    )
  );

create policy "timeline_criteria: read when timeline accessible"
  on public.timeline_criteria for select using (
    exists (
      select 1 from public.timelines t where t.id = timeline_id
        and (t.is_public or t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'viewer'))
    )
  );
create policy "timeline_criteria: editor can manage"
  on public.timeline_criteria for all using (
    exists (
      select 1 from public.timelines t where t.id = timeline_id
        and (t.owner_id = auth.uid() or public.has_timeline_access(t.id, 'editor'))
    )
  );


-- =============================================================
-- 9. SAMPLE DATA
-- =============================================================

-- Labels
insert into public.labels (name, color) values
  ('Antigüedad',        '#a78bfa'),
  ('Edad Media',        '#60a5fa'),
  ('Edad Moderna',      '#34d399'),
  ('Contemporáneo',     '#f87171'),
  ('Europa',            '#fbbf24'),
  ('América',           '#fb923c'),
  ('Guerra',            '#ef4444'),
  ('Cultura',           '#8b5cf6'),
  ('Ciencia',           '#10b981')
on conflict do nothing;

-- Criteria
insert into public.criteria (name, description, type) values
  ('Región geográfica',  'Continente o zona geográfica principal del periodo.', 'geographic'),
  ('Civilización',       'Cultura o civilización protagonista.',                'thematic'),
  ('Impacto global',     'Alcance de los hechos: local, regional o mundial.',   'classification'),
  ('Fuente primaria',    'Basado en fuentes directas del período.',             'evaluation'),
  ('Nivel educativo',    'Público objetivo: escolar, universitario, experto.',  'filter')
on conflict do nothing;

-- Timelines (no owner — public demo data)
insert into public.timelines (title, description, period_start, period_end, is_public) values
  ('Imperio Romano',       'Del reino a la caída del Imperio de Occidente.',          -753, 476,  true),
  ('Revolución Francesa',  'Período de transformación política y social en Francia.',  1789, 1799, true),
  ('Segunda Guerra Mundial','El conflicto armado más devastador de la historia.',      1939, 1945, true)
on conflict do nothing;

-- Events — Imperio Romano
with t as (select id from public.timelines where title = 'Imperio Romano' limit 1)
insert into public.events (timeline_id, title, description, year, category, importance) values
  ((select id from t), 'Fundación de Roma',              'Según la tradición, Rómulo funda la ciudad de Roma.',                 -753, 'cultural',   5),
  ((select id from t), 'Inicio de la República',         'Derrocamiento del último rey etrusco, Tarquinio el Soberbio.',        -509, 'political',  5),
  ((select id from t), 'Primera Guerra Púnica',          'Inicio del conflicto entre Roma y Cartago por Sicilia.',              -264, 'military',   4),
  ((select id from t), 'Julio César, Dictador perpetuo', 'César asume el poder absoluto; asesinado en los Idus de Marzo.',      -44,  'political',  5),
  ((select id from t), 'Augusto, primer Emperador',      'Octavio Augusto inaugura el Principado.',                             -27,  'political',  5),
  ((select id from t), 'Incendio de Roma',               'Gran incendio durante el reinado de Nerón.',                          64,   'cultural',   3),
  ((select id from t), 'Destrucción de Pompeya',         'La erupción del Vesubio sepulta Pompeya y Herculano.',                79,   'cultural',   4),
  ((select id from t), 'Edicto de Milán',                'Constantino I decreta la tolerancia religiosa en el Imperio.',        313,  'religious',  4),
  ((select id from t), 'Caída del Imperio de Occidente', 'Rómulo Augústulo es depuesto por Odoacro.',                          476,  'political',  5)
on conflict do nothing;

-- Events — Revolución Francesa
with t as (select id from public.timelines where title = 'Revolución Francesa' limit 1)
insert into public.events (timeline_id, title, description, year, category, importance) values
  ((select id from t), 'Estados Generales',     'Luis XVI convoca los Estados Generales por la crisis fiscal.',       1789, 'political', 4),
  ((select id from t), 'Asamblea Nacional',     'El Tercer Estado se declara Asamblea Nacional Constituyente.',      1789, 'political', 5),
  ((select id from t), 'Toma de la Bastilla',   'El pueblo de París asalta la prisión de la Bastilla el 14 de julio.',1789, 'military',  5),
  ((select id from t), 'Declaración de Derechos','Aprobación de la Declaración de los Derechos del Hombre.',         1789, 'political', 5),
  ((select id from t), 'Ejecución de Luis XVI', 'El rey Luis XVI es guillotinado en la plaza de la Revolución.',     1793, 'political', 5),
  ((select id from t), 'El Terror',             'Robespierre dirige el Comité de Salvación Pública.',                1793, 'political', 4),
  ((select id from t), 'Golpe del 18 Brumario', 'Napoleón Bonaparte da el golpe de Estado que cierra la Revolución.',1799, 'political', 5)
on conflict do nothing;

-- Events — Segunda Guerra Mundial
with t as (select id from public.timelines where title = 'Segunda Guerra Mundial' limit 1)
insert into public.events (timeline_id, title, description, year, category, importance) values
  ((select id from t), 'Invasión de Polonia',       'Alemania invade Polonia; Francia y Reino Unido declaran la guerra.',1939, 'military',  5),
  ((select id from t), 'Batalla de Francia',        'Alemania conquista Francia en seis semanas.',                       1940, 'military',  5),
  ((select id from t), 'Operación Barbarroja',      'Alemania invade la Unión Soviética rompiendo el pacto Molotov.',    1941, 'military',  5),
  ((select id from t), 'Ataque a Pearl Harbor',     'Japón ataca la base naval estadounidense; EE.UU. entra en la guerra.',1941,'military', 5),
  ((select id from t), 'Batalla de Stalingrado',    'Punto de inflexión en el frente oriental; rendición alemana.',      1943, 'military',  5),
  ((select id from t), 'Desembarco de Normandía',   'Los Aliados abren el frente occidental en las playas de Normandía.',1944, 'military',  5),
  ((select id from t), 'Bombas atómicas en Japón',  'EE.UU. lanza bombas atómicas sobre Hiroshima y Nagasaki.',         1945, 'military',  5),
  ((select id from t), 'Rendición de Japón y fin',  'Japón se rinde el 2 de septiembre; fin oficial de la guerra.',     1945, 'political', 5)
on conflict do nothing;

-- Assign labels to timelines
with
  romano    as (select id from public.timelines where title = 'Imperio Romano'        limit 1),
  francesa  as (select id from public.timelines where title = 'Revolución Francesa'   limit 1),
  ww2       as (select id from public.timelines where title = 'Segunda Guerra Mundial' limit 1),
  antigua   as (select id from public.labels where name = 'Antigüedad'   limit 1),
  moderna   as (select id from public.labels where name = 'Edad Moderna' limit 1),
  contemp   as (select id from public.labels where name = 'Contemporáneo' limit 1),
  europa    as (select id from public.labels where name = 'Europa'        limit 1),
  guerra    as (select id from public.labels where name = 'Guerra'        limit 1)
insert into public.timeline_labels (timeline_id, label_id) values
  ((select id from romano),   (select id from antigua)),
  ((select id from romano),   (select id from europa)),
  ((select id from francesa), (select id from moderna)),
  ((select id from francesa), (select id from europa)),
  ((select id from ww2),      (select id from contemp)),
  ((select id from ww2),      (select id from guerra)),
  ((select id from ww2),      (select id from europa))
on conflict do nothing;

-- Assign criteria to timelines
with
  romano   as (select id from public.timelines where title = 'Imperio Romano'        limit 1),
  francesa as (select id from public.timelines where title = 'Revolución Francesa'   limit 1),
  ww2      as (select id from public.timelines where title = 'Segunda Guerra Mundial' limit 1),
  geo      as (select id from public.criteria where name = 'Región geográfica' limit 1),
  civ      as (select id from public.criteria where name = 'Civilización'       limit 1),
  impacto  as (select id from public.criteria where name = 'Impacto global'     limit 1)
insert into public.timeline_criteria (timeline_id, criteria_id, value) values
  ((select id from romano),   (select id from geo),     'Europa / Mediterráneo'),
  ((select id from romano),   (select id from civ),     'Romana'),
  ((select id from romano),   (select id from impacto), 'regional'),
  ((select id from francesa), (select id from geo),     'Europa Occidental'),
  ((select id from francesa), (select id from impacto), 'global'),
  ((select id from ww2),      (select id from geo),     'Global'),
  ((select id from ww2),      (select id from impacto), 'global')
on conflict do nothing;
