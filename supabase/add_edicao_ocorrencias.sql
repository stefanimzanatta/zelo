-- ============================================================
-- ZELO — Permitir edição e exclusão de ocorrências
-- ============================================================
-- Até agora só existia policy de INSERT e SELECT em `ocorrencias`.
-- Professor só pode editar/excluir ocorrências que ELE MESMO
-- registrou, e só de turmas que ainda leciona. Coordenação pode
-- gerenciar qualquer ocorrência (correção administrativa).
-- ============================================================

create policy "professor edita suas ocorrencias"
  on ocorrencias for update
  using (professor_id = auth.uid() and professor_leciona_turma(turma_id))
  with check (professor_id = auth.uid() and professor_leciona_turma(turma_id));

create policy "professor exclui suas ocorrencias"
  on ocorrencias for delete
  using (professor_id = auth.uid() and professor_leciona_turma(turma_id));

create policy "coordenacao gerencia ocorrencias"
  on ocorrencias for all
  using (auth_role() = 'coordenacao')
  with check (auth_role() = 'coordenacao');
