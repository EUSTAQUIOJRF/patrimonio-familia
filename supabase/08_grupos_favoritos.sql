-- Grupos de favoritos: você cria grupos com o nome que quiser ("Dividendos", "Para comprar"…)
-- e coloca neles os favoritos que quiser. Um ativo pode estar em vários grupos.
-- Rode uma vez no Supabase: SQL Editor -> New query -> colar -> Run. Pode rodar de novo sem problema.
-- (Exige que o 04_fase3.sql, dos favoritos, já tenha sido rodado.)

create table if not exists public.grupos_favoritos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(btrim(nome)) between 1 and 40),
  ordem integer not null default 0,
  criado_em timestamptz not null default now()
);

-- Se o favorito sai da lista, ele sai dos grupos junto (on delete cascade).
create table if not exists public.grupo_ativos (
  grupo_id uuid not null references public.grupos_favoritos(id) on delete cascade,
  ativo_id uuid not null references public.favoritos(ativo_id) on delete cascade,
  ordem integer not null default 0,
  primary key (grupo_id, ativo_id)
);

alter table public.grupos_favoritos enable row level security;
alter table public.grupo_ativos enable row level security;

drop policy if exists logados_tudo on public.grupos_favoritos;
create policy logados_tudo on public.grupos_favoritos for all to authenticated using (true) with check (true);
drop policy if exists logados_tudo on public.grupo_ativos;
create policy logados_tudo on public.grupo_ativos for all to authenticated using (true) with check (true);

revoke all on public.grupos_favoritos from anon;
revoke all on public.grupo_ativos from anon;
grant select, insert, update, delete on public.grupos_favoritos to authenticated, service_role;
grant select, insert, update, delete on public.grupo_ativos to authenticated, service_role;
