-- Metas independentes: além de "patrimônio" e "ativo", agora existem
--   moeda  = só o que está lançado em uma moeda (ex.: US$ 5.000 em dólar)
--   classe = só os ativos de um tipo da carteira (ex.: R$ 100.000 em FIIs)
-- Rode uma vez no Supabase: SQL Editor -> New query -> colar -> Run. Pode rodar de novo sem problema.

alter table public.metas add column if not exists classe text;

alter table public.metas drop constraint if exists metas_tipo_check;
alter table public.metas add constraint metas_tipo_check
  check (tipo in ('patrimonio','ativo','classe','moeda'));

alter table public.metas drop constraint if exists metas_check;
alter table public.metas add constraint metas_check check (
  (tipo = 'patrimonio' and alvo_valor is not null)
  or (tipo = 'moeda' and alvo_valor is not null)
  or (tipo = 'classe' and classe is not null and alvo_valor is not null)
  or (tipo = 'ativo' and ativo_id is not null and (alvo_valor is not null or alvo_quantidade is not null))
);
