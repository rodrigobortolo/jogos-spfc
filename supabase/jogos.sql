-- Tabela dos jogos do São Paulo e regras de segurança.
-- No Supabase: SQL Editor → cole tudo → troque SEU-EMAIL@exemplo.com pelo seu e-mail (2 vezes) → Run.
-- Troque o e-mail SÓ no SQL Editor: não salve este arquivo com o seu e-mail (o repositório é público).

create table if not exists public.jogos_spfc (
  id            text primary key,          -- data + ordem no dia, ex.: 1936-01-25-1
  data          date not null,             -- para ordenar
  j             jsonb not null,            -- o jogo: competição, placar, gols, técnico...
  atualizado_em timestamptz not null default now()
);

create index if not exists jogos_spfc_data on public.jogos_spfc (data);

alter table public.jogos_spfc enable row level security;

-- Qualquer pessoa pode ver os jogos (o site é público)
drop policy if exists "todos veem" on public.jogos_spfc;
create policy "todos veem" on public.jogos_spfc
  for select using (true);

-- Só o dono (logado com este e-mail) pode inserir, editar e apagar
drop policy if exists "so o dono altera" on public.jogos_spfc;
create policy "so o dono altera" on public.jogos_spfc
  for all to authenticated
  using      (lower(auth.jwt() ->> 'email') = lower('SEU-EMAIL@exemplo.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('SEU-EMAIL@exemplo.com'));

-- Permissões da tabela (projetos novos do Supabase não liberam sozinhos)
grant select on public.jogos_spfc to anon, authenticated;
grant insert, update, delete on public.jogos_spfc to authenticated;
