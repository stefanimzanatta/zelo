# Diagrama ER do Zelo

Este diagrama foi montado com base nos schemas e migrations em [supabase/schema.sql](../supabase/schema.sql), [supabase/triggers.sql](../supabase/triggers.sql) e nas migrações extras em [supabase](../supabase).

## Entidades principais

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
        string email
    }

    profiles {
        uuid id PK, FK
        text nome
        text email
        text role
        timestamptz created_at
    }

    turmas {
        uuid id PK
        text nome
        int ano_letivo
        timestamptz created_at
        text imagem_url
    }

    professor_turma {
        uuid id PK
        uuid professor_id FK
        uuid turma_id FK
        text disciplina
    }

    alunos {
        uuid id PK
        text nome
        uuid turma_id FK
        timestamptz created_at
        text foto_url
    }

    aluno_responsavel {
        uuid id PK
        uuid aluno_id FK
        uuid responsavel_id FK
    }

    tipos_ocorrencia {
        uuid id PK
        text nome
        int gravidade
        boolean notificacao_imediata
        timestamptz created_at
    }

    ocorrencias {
        uuid id PK
        uuid aluno_id FK
        uuid professor_id FK
        uuid turma_id FK
        uuid tipo_id FK
        text disciplina
        text observacao
        timestamptz created_at
    }

    notificacoes {
        uuid id PK
        uuid ocorrencia_id FK
        uuid responsavel_id FK
        text canal
        text status
        timestamptz enviado_em
    }

    ocorrencia_leituras {
        uuid id PK
        uuid ocorrencia_id FK
        uuid responsavel_id FK
        timestamptz lida_em
    }

    vw_reincidencia_30_dias {
        uuid aluno_id PK, FK
        int total_ocorrencias
        timestamptz ultima_ocorrencia
    }

    AUTH_USERS ||--|| profiles : "extende / 1:1"
    profiles ||--o{ professor_turma : "é professor"
    turmas ||--o{ professor_turma : "tem vínculos"
    turmas ||--o{ alunos : "contém"
    alunos ||--o{ aluno_responsavel : "tem responsáveis"
    profiles ||--o{ aluno_responsavel : "é responsável"
    profiles ||--o{ ocorrencias : "registra"
    alunos ||--o{ ocorrencias : "recebe"
    turmas ||--o{ ocorrencias : "ocorre em"
    tipos_ocorrencia ||--o{ ocorrencias : "classifica"
    ocorrencias ||--o{ notificacoes : "gera"
    profiles ||--o{ notificacoes : "recebe"
    ocorrencias ||--o{ ocorrencia_leituras : "é lida"
    profiles ||--o{ ocorrencia_leituras : "marca leitura"
    alunos ||--|| vw_reincidencia_30_dias : "agrega"
```

## Relacionamentos e regras de negócio

### 1. profiles

A tabela `profiles` é a extensão do usuário autenticado do Supabase Auth.

- cada usuário autenticado pode ter um único perfil
- o `role` define o tipo de acesso: `professor`, `coordenacao` ou `responsavel`

### 2. turmas e professor_turma

A associação entre professor e turma é feita em `professor_turma`.

- um professor pode ter vários vínculos
- uma turma pode ter vários professores
- cada vínculo tem a disciplina informada

### 3. alunos e aluno_responsavel

- cada aluno pertence a uma turma
- um aluno pode ter vários responsáveis
- um responsável pode estar vinculado a vários alunos

### 4. tipos_ocorrencia e ocorrencias

- cada ocorrência é classificada por um tipo
- `gravidade` influencia a priorização e a lógica de negócio
- `notificacao_imediata` dispara criação automática de `notificacoes`

### 5. ocorrencias, notificacoes e ocorrencia_leituras

- uma ocorrência pode gerar muitas notificações, uma para cada responsável do aluno
- cada responsável pode marcar a leitura de uma ocorrência em `ocorrencia_leituras`
- a leitura fica persistida no banco para não depender só do estado da tela

### 6. view de reincidência

A view `vw_reincidencia_30_dias` agrega ocorrências por aluno nos últimos 30 dias.

Isso alimenta o painel da coordenação para identificar alunos com maior recorrência.

---

## Observações sobre as migrações extras

Além do schema principal, a pasta [supabase](../supabase) contém migrações que complementarmente adicionam:

- foto de aluno em `alunos.foto_url`
- imagem de turma em `turmas.imagem_url`
- persistência de leitura de aviso em `ocorrencia_leituras`
- políticas de edição/exclusão de ocorrências
- regras de Storage para buckets de imagem

Essas extensões não mudam o núcleo do modelo, mas ampliam o domínio do sistema.

---

## Resumo conceitual

O modelo ER do Zelo representa um sistema escolar de gestão de ocorrências com estas relações centrais:

- `profiles` = pessoas do sistema
- `turmas` = agrupamento de alunos
- `alunos` = estudantes
- `professor_turma` = vínculo professor/turma/disciplina
- `aluno_responsavel` = vínculo aluno/responsável
- `tipos_ocorrencia` = classificação da ocorrência
- `ocorrencias` = registro principal do fenômeno
- `notificacoes` = comunicação a responsáveis
- `ocorrencia_leituras` = confirmação de leitura do aviso

Se quiser, posso também criar uma versão em formato de diagramas separados por módulo (usuários, acadêmico, ocorrências e notificações) ou uma versão PNG/SVG exportável.
