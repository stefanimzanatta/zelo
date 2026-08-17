-- ============================================================
-- ZELO — Correção: faltavam políticas de escrita (INSERT/UPDATE/DELETE)
-- para a coordenação nas tabelas turmas e alunos.
-- As políticas anteriores só cobriam leitura (SELECT), por isso
-- o cadastro retornava 403 Forbidden.
-- ============================================================

create policy "coordenacao gerencia turmas"
  on turmas for all
  using (auth_role() = 'coordenacao')
  with check (auth_role() = 'coordenacao');

create policy "coordenacao gerencia alunos"
  on alunos for all
  using (auth_role() = 'coordenacao')
  with check (auth_role() = 'coordenacao');
