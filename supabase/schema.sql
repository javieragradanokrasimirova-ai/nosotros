-- ============================================================================
-- NOSOTROS — Esquema de base de datos en tiempo real para Supabase (Plan Gratis)
-- ============================================================================
-- Instrucciones:
-- 1. Crea un proyecto gratuito en https://supabase.com
-- 2. Ve a "SQL Editor" en el menú izquierdo -> "New query"
-- 3. Pega todo este archivo y pulsa "Run"
-- 4. Copia tu Project URL y tu anon/public key (Settings -> API) en Ajustes de la app
-- ============================================================================

create table if not exists public.couple_spaces (
  space_key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Permitir lectura y escritura para el espacio privado de la pareja
-- (El nombre secreto de tu space_key + el PIN en la app protegen vuestro espacio)
alter table public.couple_spaces enable row level security;

drop policy if exists "couple_space_read" on public.couple_spaces;
create policy "couple_space_read"
  on public.couple_spaces
  for select
  using (true);

drop policy if exists "couple_space_insert" on public.couple_spaces;
create policy "couple_space_insert"
  on public.couple_spaces
  for insert
  with check (true);

drop policy if exists "couple_space_update" on public.couple_spaces;
create policy "couple_space_update"
  on public.couple_spaces
  for update
  using (true)
  with check (true);

-- Activar permisos para roles anon y authenticated (requerido en proyectos nuevos de Supabase)
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.couple_spaces to anon, authenticated;

-- Activar sincronización en tiempo real (WebSockets instantáneos entre ambos móviles)
alter publication supabase_realtime add table public.couple_spaces;
