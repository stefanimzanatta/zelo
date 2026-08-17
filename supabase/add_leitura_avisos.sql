-- ============================================================
-- ZELO — Status de leitura dos avisos (persistente)
-- ============================================================
-- Antes, "Lido" era um estado só de tela (useState), por isso
-- voltava a "Pendente" ao sair e voltar. Esta tabela guarda de
-- fato quem já leu o quê.
--
-- Usamos uma tabela separada (em vez de uma coluna `lida` direto
-- em `ocorrencias`) porque leitura é por RESPONSÁVEL — evita
-- afrouxar a RLS de `ocorrencias` só para permitir esse update.
-- ============================================================

create table ocorrencia_leituras (
  id uuid primary key default gen_random_uuid(),
  ocorrencia_id uuid not null references ocorrencias(id) on delete cascade,
  responsavel_id uuid not null references profiles(id) on delete cascade,
  lida_em timestamptz not null default now(),
  unique (ocorrencia_id, responsavel_id)
);

alter table ocorrencia_leituras enable row level security;

create policy "responsavel ve suas proprias leituras"
  on ocorrencia_leituras for select
  using (responsavel_id = auth.uid());

create policy "responsavel marca suas proprias leituras"
  on ocorrencia_leituras for insert
  with check (responsavel_id = auth.uid());

create policy "coordenacao ve todas as leituras"
  on ocorrencia_leituras for select
  using (auth_role() = 'coordenacao');
