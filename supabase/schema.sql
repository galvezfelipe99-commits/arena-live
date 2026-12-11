-- =====================================================================
-- Arena Live â€” esquema universal de competencias + votaciÃ³n en vivo
-- Copiar y pegar completo en Supabase â†’ SQL Editor â†’ Run.
-- Es idempotente: se puede ejecutar mÃ¡s de una vez.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- EVENTS: una competencia. La disciplina y las reglas de puntuaciÃ³n
-- viven en `config` (jsonb) para soportar cualquier formato.
--   config = { "criteria": ["Flow", ...], "max_score": 10, "format": "1vs1" }
-- ---------------------------------------------------------------------
create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  discipline   text not null default 'freestyle',
  description  text,
  config       jsonb not null default '{"criteria": ["Puntaje"], "max_score": 10, "format": "1vs1"}'::jsonb,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- COMPETITORS: participantes (MCs, equipos, debatientes, atletas...).
-- ---------------------------------------------------------------------
create table if not exists public.competitors (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events(id) on delete cascade,
  name        text not null,
  alias       text,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists competitors_event_id_idx on public.competitors(event_id);

-- ---------------------------------------------------------------------
-- MATCHES: enfrentamientos / batallas / rondas.
-- status: pending | live | finished
-- ---------------------------------------------------------------------
create table if not exists public.matches (
  id               uuid primary key default gen_random_uuid(),
  event_id         uuid not null references public.events(id) on delete cascade,
  round            text not null default 'Ronda 1',
  competitor_a_id  uuid,
  competitor_b_id  uuid,
  status           text not null default 'pending' check (status in ('pending', 'live', 'finished')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint matches_competitor_a_id_fkey foreign key (competitor_a_id) references public.competitors(id) on delete set null,
  constraint matches_competitor_b_id_fkey foreign key (competitor_b_id) references public.competitors(id) on delete set null
);
create index if not exists matches_event_id_idx on public.matches(event_id);
create index if not exists matches_status_idx on public.matches(status);
create index if not exists matches_competitor_a_idx on public.matches(competitor_a_id);
create index if not exists matches_competitor_b_idx on public.matches(competitor_b_id);

-- ---------------------------------------------------------------------
-- VOTES: un registro por (batalla, competidor, jurado).
-- scores = { "Flow": 8, "Punchlines": 9, ... } ; total = suma.
-- ---------------------------------------------------------------------
create table if not exists public.votes (
  id             uuid primary key default gen_random_uuid(),
  match_id       uuid not null references public.matches(id) on delete cascade,
  competitor_id  uuid not null references public.competitors(id) on delete cascade,
  judge_name     text not null,
  scores         jsonb not null default '{}'::jsonb,
  total          numeric not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint votes_unique_judge unique (match_id, competitor_id, judge_name)
);
create index if not exists votes_match_id_idx on public.votes(match_id);
create index if not exists votes_competitor_id_idx on public.votes(competitor_id);

-- ---------------------------------------------------------------------
-- AUDIENCE_VOTES: voto del pÃºblico (1 por persona y batalla, cambiable).
-- voter_id es un id anÃ³nimo guardado en el navegador del votante.
-- ---------------------------------------------------------------------
create table if not exists public.audience_votes (
  id             uuid primary key default gen_random_uuid(),
  match_id       uuid not null references public.matches(id) on delete cascade,
  competitor_id  uuid not null references public.competitors(id) on delete cascade,
  voter_id       text not null check (char_length(voter_id) between 8 and 64),
  created_at     timestamptz not null default now(),
  constraint audience_votes_one_per_voter unique (match_id, voter_id)
);
create index if not exists audience_votes_match_id_idx on public.audience_votes(match_id);
create index if not exists audience_votes_competitor_id_idx on public.audience_votes(competitor_id);

-- ---------------------------------------------------------------------
-- updated_at automÃ¡tico
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists matches_set_updated_at on public.matches;
create trigger matches_set_updated_at before update on public.matches
  for each row execute function public.set_updated_at();

drop trigger if exists votes_set_updated_at on public.votes;
create trigger votes_set_updated_at before update on public.votes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- REALTIME: publicar cambios de matches y votes
-- ---------------------------------------------------------------------
alter table public.matches replica identity full;
alter table public.votes   replica identity full;
alter table public.audience_votes replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'audience_votes'
  ) then
    alter publication supabase_realtime add table public.audience_votes;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'matches'
  ) then
    alter publication supabase_realtime add table public.matches;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'votes'
  ) then
    alter publication supabase_realtime add table public.votes;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- RLS â€” POLÃTICAS ABIERTAS SOLO PARA LA DEMO.
-- Cualquiera con la anon key puede leer/escribir. Antes de producciÃ³n,
-- restringir escritura a usuarios autenticados con rol de jurado/admin.
-- ---------------------------------------------------------------------
alter table public.events      enable row level security;
alter table public.competitors enable row level security;
alter table public.matches     enable row level security;
alter table public.votes       enable row level security;
alter table public.audience_votes enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.events, public.competitors, public.matches, public.votes, public.audience_votes to anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['events', 'competitors', 'matches', 'votes', 'audience_votes'] loop
    execute format('drop policy if exists "demo_select_%1$s" on public.%1$I', t);
    execute format('drop policy if exists "demo_insert_%1$s" on public.%1$I', t);
    execute format('drop policy if exists "demo_update_%1$s" on public.%1$I', t);
    execute format('create policy "demo_select_%1$s" on public.%1$I for select to anon, authenticated using (true)', t);
    execute format('create policy "demo_insert_%1$s" on public.%1$I for insert to anon, authenticated with check (true)', t);
    execute format('create policy "demo_update_%1$s" on public.%1$I for update to anon, authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- SEED: batalla de Freestyle de demostraciÃ³n
-- ---------------------------------------------------------------------
insert into public.events (id, name, discipline, description, config) values
  ('11111111-1111-4111-8111-111111111111',
   'Batalla de Gallos â€” Demo Supabase',
   'freestyle',
   'Torneo 1vs1 de freestyle. Tres jurados puntÃºan cada MC por criterio.',
   '{"criteria": ["Flow", "Punchlines", "Puesta en escena"], "max_score": 10, "format": "1vs1"}'::jsonb)
on conflict (id) do nothing;

insert into public.competitors (id, event_id, name, alias) values
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-111111111111', 'Kairo',  'El Arquitecto'),
  ('22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-111111111111', 'Nova',   'La Tormenta'),
  ('22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-111111111111', 'Zeta',   'Doble Filo'),
  ('22222222-2222-4222-8222-000000000004', '11111111-1111-4111-8111-111111111111', 'LÃ­rika', 'Pluma Fina')
on conflict (id) do nothing;

insert into public.matches (id, event_id, round, competitor_a_id, competitor_b_id, status) values
  ('33333333-3333-4333-8333-000000000001', '11111111-1111-4111-8111-111111111111', 'Semifinal 1',
   '22222222-2222-4222-8222-000000000001', '22222222-2222-4222-8222-000000000002', 'live'),
  ('33333333-3333-4333-8333-000000000002', '11111111-1111-4111-8111-111111111111', 'Semifinal 2',
   '22222222-2222-4222-8222-000000000003', '22222222-2222-4222-8222-000000000004', 'pending')
on conflict (id) do nothing;

insert into public.votes (match_id, competitor_id, judge_name, scores, total) values
  ('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000001', 'Jurado 1',
   '{"Flow": 8, "Punchlines": 7, "Puesta en escena": 9}'::jsonb, 24),
  ('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000002', 'Jurado 1',
   '{"Flow": 9, "Punchlines": 8, "Puesta en escena": 8}'::jsonb, 25),
  ('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000001', 'Jurado 2',
   '{"Flow": 7, "Punchlines": 9, "Puesta en escena": 8}'::jsonb, 24),
  ('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000002', 'Jurado 2',
   '{"Flow": 8, "Punchlines": 7, "Puesta en escena": 7}'::jsonb, 22)
on conflict (match_id, competitor_id, judge_name) do nothing;
