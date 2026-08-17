-- ============================================================
-- ZELO — Adicionar foto do aluno
-- ============================================================
-- 1. Nova coluna na tabela alunos, guardando a URL pública da foto
-- 2. Bucket de Storage pra hospedar as imagens
-- 3. Políticas: só a coordenação pode enviar/substituir/excluir fotos;
--    qualquer usuário autenticado pode visualizar (professor precisa
--    ver o rosto do aluno na hora de registrar ocorrência, responsável
--    também vê no feed de avisos)
-- ============================================================

alter table alunos add column if not exists foto_url text;

-- Cria o bucket (idempotente — não dá erro se já existir)
insert into storage.buckets (id, name, public)
values ('fotos-alunos', 'fotos-alunos', true)
on conflict (id) do nothing;

-- Qualquer usuário autenticado pode ler as fotos (bucket já é público,
-- mas esta policy cobre o acesso via SDK autenticado também)
create policy "leitura publica de fotos de alunos"
  on storage.objects for select
  using (bucket_id = 'fotos-alunos');

-- Só a coordenação pode enviar novas fotos
create policy "coordenacao envia fotos de alunos"
  on storage.objects for insert
  with check (bucket_id = 'fotos-alunos' and auth_role() = 'coordenacao');

-- Só a coordenação pode substituir fotos existentes
create policy "coordenacao atualiza fotos de alunos"
  on storage.objects for update
  using (bucket_id = 'fotos-alunos' and auth_role() = 'coordenacao');

-- Só a coordenação pode excluir fotos
create policy "coordenacao exclui fotos de alunos"
  on storage.objects for delete
  using (bucket_id = 'fotos-alunos' and auth_role() = 'coordenacao');
