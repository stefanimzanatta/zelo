-- ============================================================
-- ZELO — Correção: recursão infinita nas políticas de RLS
-- ============================================================
-- As funções auxiliares consultavam tabelas que, por sua vez,
-- têm RLS habilitado e usam essas mesmas funções em suas
-- políticas — gerando um loop (profiles -> auth_role() ->
-- profiles -> auth_role() -> ...) que o Postgres aborta com erro.
--
-- SECURITY DEFINER faz a função rodar com os privilégios de quem
-- a criou (ignorando RLS internamente), então ela consegue ler o
-- profiles/aluno_responsavel/professor_turma sem reacionar as
-- próprias políticas. Isso é seguro aqui porque cada função só
-- olha dados amarrados ao auth.uid() do usuário logado.
-- ============================================================

create or replace function auth_role()
returns text
language sql stable
security definer
set search_path = public
as $$
  select role from profiles where id = auth.uid();
$$;

create or replace function professor_leciona_turma(p_turma_id uuid)
returns boolean
language sql stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from professor_turma
    where professor_id = auth.uid() and turma_id = p_turma_id
  );
$$;

create or replace function responsavel_do_aluno(p_aluno_id uuid)
returns boolean
language sql stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from aluno_responsavel
    where responsavel_id = auth.uid() and aluno_id = p_aluno_id
  );
$$;
