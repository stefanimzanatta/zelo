-- ============================================================
-- ZELO — Schema do banco de dados (Supabase / PostgreSQL)
-- ============================================================
-- Este schema já implementa o controle de acesso (RBAC) via
-- Row Level Security (RLS) diretamente no banco, para que as
-- regras de visibilidade não dependam só do código do app:
--   - professor: só vê/registra ocorrências das turmas que leciona
--   - coordenação: vê tudo
--   - responsável: só vê ocorrências/avisos dos próprios filhos
-- ============================================================

-- ------------------------------------------------------------
-- 1. PERFIS (estende auth.users do Supabase Auth)
-- ------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null,
  role text not null check (role in ('professor', 'coordenacao', 'responsavel')),
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 2. TURMAS
-- ------------------------------------------------------------
create table turmas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,           -- ex: "9º Ano B"
  ano_letivo int not null,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 3. VÍNCULO PROFESSOR <-> TURMA (um professor pode lecionar
--    mais de uma disciplina/turma; uma turma tem vários professores)
-- ------------------------------------------------------------
create table professor_turma (
  id uuid primary key default gen_random_uuid(),
  professor_id uuid not null references profiles(id) on delete cascade,
  turma_id uuid not null references turmas(id) on delete cascade,
  disciplina text not null,
  unique (professor_id, turma_id, disciplina)
);

-- ------------------------------------------------------------
-- 4. ALUNOS
-- ------------------------------------------------------------
create table alunos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  turma_id uuid not null references turmas(id) on delete restrict,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 5. VÍNCULO ALUNO <-> RESPONSÁVEL
--    (cadastrado pela coordenação, NÃO pelo próprio responsável —
--     por segurança, evita autoassociação indevida)
-- ------------------------------------------------------------
create table aluno_responsavel (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  responsavel_id uuid not null references profiles(id) on delete cascade,
  unique (aluno_id, responsavel_id)
);

-- ------------------------------------------------------------
-- 6. TIPOS DE OCORRÊNCIA (configurável pela coordenação)
-- ------------------------------------------------------------
create table tipos_ocorrencia (
  id uuid primary key default gen_random_uuid(),
  nome text not null,                     -- ex: "Uso indevido de celular"
  gravidade int not null default 1,       -- 1 = leve, 2 = média, 3 = grave
  notificacao_imediata boolean not null default false,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 7. OCORRÊNCIAS
-- ------------------------------------------------------------
create table ocorrencias (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  professor_id uuid not null references profiles(id) on delete restrict,
  turma_id uuid not null references turmas(id) on delete restrict,
  tipo_id uuid not null references tipos_ocorrencia(id) on delete restrict,
  disciplina text,
  observacao text,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 8. NOTIFICAÇÕES ENVIADAS AOS RESPONSÁVEIS
-- ------------------------------------------------------------
create table notificacoes (
  id uuid primary key default gen_random_uuid(),
  ocorrencia_id uuid not null references ocorrencias(id) on delete cascade,
  responsavel_id uuid not null references profiles(id) on delete cascade,
  canal text not null check (canal in ('email', 'whatsapp', 'push')),
  status text not null default 'pendente' check (status in ('pendente', 'enviado', 'falhou')),
  enviado_em timestamptz
);

-- ============================================================
-- FUNÇÕES AUXILIARES
-- ============================================================

-- Retorna o papel (role) do usuário autenticado
create or replace function auth_role()
returns text
language sql stable
security definer
set search_path = public
as $$
  select role from profiles where id = auth.uid();
$$;

-- Verifica se o professor autenticado leciona para a turma informada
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

-- Verifica se o responsável autenticado é vinculado ao aluno informado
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

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table profiles enable row level security;
alter table turmas enable row level security;
alter table professor_turma enable row level security;
alter table alunos enable row level security;
alter table aluno_responsavel enable row level security;
alter table tipos_ocorrencia enable row level security;
alter table ocorrencias enable row level security;
alter table notificacoes enable row level security;

-- ---------- profiles ----------
create policy "usuario ve o proprio perfil"
  on profiles for select
  using (id = auth.uid() or auth_role() = 'coordenacao');

-- ---------- turmas ----------
create policy "coordenacao ve todas as turmas"
  on turmas for select
  using (auth_role() = 'coordenacao');

create policy "professor ve turmas que leciona"
  on turmas for select
  using (professor_leciona_turma(id));

create policy "coordenacao gerencia turmas"
  on turmas for insert
  with check (auth_role() = 'coordenacao');

create policy "coordenacao atualiza turmas"
  on turmas for update
  using (auth_role() = 'coordenacao')
  with check (auth_role() = 'coordenacao');

create policy "coordenacao exclui turmas"
  on turmas for delete
  using (auth_role() = 'coordenacao');

-- ---------- professor_turma ----------
create policy "coordenacao gerencia vinculos"
  on professor_turma for all
  using (auth_role() = 'coordenacao');

create policy "professor ve seus proprios vinculos"
  on professor_turma for select
  using (professor_id = auth.uid());

-- ---------- alunos ----------
create policy "coordenacao ve todos os alunos"
  on alunos for select
  using (auth_role() = 'coordenacao');

create policy "professor ve alunos das turmas que leciona"
  on alunos for select
  using (professor_leciona_turma(turma_id));

create policy "responsavel ve apenas seus filhos"
  on alunos for select
  using (responsavel_do_aluno(id));

create policy "coordenacao cadastra alunos"
  on alunos for insert
  with check (auth_role() = 'coordenacao');

create policy "coordenacao atualiza alunos"
  on alunos for update
  using (auth_role() = 'coordenacao')
  with check (auth_role() = 'coordenacao');

create policy "coordenacao exclui alunos"
  on alunos for delete
  using (auth_role() = 'coordenacao');

-- ---------- aluno_responsavel ----------
create policy "coordenacao gerencia vinculo aluno-responsavel"
  on aluno_responsavel for all
  using (auth_role() = 'coordenacao');

create policy "responsavel ve seus proprios vinculos"
  on aluno_responsavel for select
  using (responsavel_id = auth.uid());

-- ---------- tipos_ocorrencia ----------
-- Leitura liberada a qualquer usuário autenticado (professor precisa
-- ver as opções ao registrar); escrita só pela coordenação.
create policy "todos autenticados leem tipos de ocorrencia"
  on tipos_ocorrencia for select
  using (auth.uid() is not null);

create policy "coordenacao gerencia tipos de ocorrencia"
  on tipos_ocorrencia for all
  using (auth_role() = 'coordenacao');

-- ---------- ocorrencias (a tabela mais sensível) ----------
create policy "coordenacao ve todas as ocorrencias"
  on ocorrencias for select
  using (auth_role() = 'coordenacao');

create policy "professor ve ocorrencias das turmas que leciona"
  on ocorrencias for select
  using (professor_leciona_turma(turma_id));

create policy "responsavel ve ocorrencias apenas dos proprios filhos"
  on ocorrencias for select
  using (responsavel_do_aluno(aluno_id));

-- INSERT: só é permitido se o professor autenticado realmente
-- leciona para a turma informada — regra central de integridade,
-- por isso vive no banco e não só na tela do app.
create policy "professor registra ocorrencia so da propria turma"
  on ocorrencias for insert
  with check (
    professor_id = auth.uid()
    and professor_leciona_turma(turma_id)
  );

-- ---------- notificacoes ----------
create policy "coordenacao ve todas as notificacoes"
  on notificacoes for select
  using (auth_role() = 'coordenacao');

create policy "responsavel ve apenas suas proprias notificacoes"
  on notificacoes for select
  using (responsavel_id = auth.uid());

-- Notificações são criadas pelo backend/trigger, não diretamente
-- pelo app do professor — nenhuma policy de insert para 'professor'.
