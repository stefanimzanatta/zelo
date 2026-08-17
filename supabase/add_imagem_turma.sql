-- ============================================================
-- ZELO — Adicionar imagem/capa da turma
-- ============================================================
-- Mesmo padrão usado pra foto do aluno (add_foto_aluno.sql):
-- coluna de URL + bucket de Storage + políticas de acesso.
-- ============================================================

alter table turmas add column if not exists imagem_url text;

insert into storage.buckets (id, name, public)
values ('fotos-turmas', 'fotos-turmas', true)
on conflict (id) do nothing;

create policy "leitura publica de fotos de turmas"
  on storage.objects for select
  using (bucket_id = 'fotos-turmas');

create policy "coordenacao envia fotos de turmas"
  on storage.objects for insert
  with check (bucket_id = 'fotos-turmas' and auth_role() = 'coordenacao');

create policy "coordenacao atualiza fotos de turmas"
  on storage.objects for update
  using (bucket_id = 'fotos-turmas' and auth_role() = 'coordenacao');

create policy "coordenacao exclui fotos de turmas"
  on storage.objects for delete
  using (bucket_id = 'fotos-turmas' and auth_role() = 'coordenacao');
