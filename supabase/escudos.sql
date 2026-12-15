-- Escudos enviados pelo próprio site (botão "Escudo" na edição do jogo, opção "todos os jogos contra este time").
-- No Supabase: SQL Editor → cole tudo → troque SEU-EMAIL@exemplo.com pelo seu e-mail (2 vezes) → Run.
-- Troque o e-mail SÓ no SQL Editor: não salve este arquivo com o seu e-mail (o repositório é público).
-- Sem esta tabela o site continua funcionando: só não guarda escudos "para todos os jogos" na nuvem.

create table if not exists public.escudos_spfc (
  nome          text primary key,          -- nome do time como aparece nos jogos, ex.: Rosario Central-ARG
  img           text not null,             -- a imagem (PNG pequeno, em texto data:image/png;base64,...)
  atualizado_em timestamptz not null default now()
);

alter table public.escudos_spfc enable row level security;

drop policy if exists "todos veem" on public.escudos_spfc;
create policy "todos veem" on public.escudos_spfc
  for select using (true);

drop policy if exists "so o dono altera" on public.escudos_spfc;
create policy "so o dono altera" on public.escudos_spfc
  for all to authenticated
  using      (lower(auth.jwt() ->> 'email') = lower('SEU-EMAIL@exemplo.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('SEU-EMAIL@exemplo.com'));

grant select on public.escudos_spfc to anon, authenticated;
grant insert, update, delete on public.escudos_spfc to authenticated;
