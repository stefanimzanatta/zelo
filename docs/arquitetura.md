# Arquitetura do Projeto Zelo

## Visão geral

O Zelo é um aplicativo mobile em React Native com Expo Router, com autenticação e autorização centralizadas no Supabase. A arquitetura do projeto prioriza duas coisas:

- interface mobile clara e segmentada por perfil
- regras de acesso e integridade no banco, via Row Level Security (RLS)

Em outras palavras, o app é a camada de apresentação; o Supabase/PostgreSQL é a camada de autenticação, autorização e persistência.

---

## Stack principal

- React Native + Expo
- Expo Router para navegação
- Supabase Auth para autenticação
- Supabase PostgreSQL para banco de dados
- Row Level Security (RLS) para controle de acesso
- AsyncStorage para persistência local de sessão

---

## Estrutura de pastas

```text
zelo/
├── app/                         # telas e rotas do Expo Router
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── login.tsx
│   ├── professor/
│   │   ├── turmas.tsx
│   │   ├── turma-detalhes.tsx
│   │   └── registro.tsx
│   ├── responsavel/
│   │   └── avisos.tsx
│   └── coordenacao/
│       ├── painel.tsx
│       ├── turmas.tsx
│       ├── alunos.tsx
│       ├── tipos-ocorrencia.tsx
│       ├── vinculos.tsx
│       ├── cadastros.tsx
│       └── cadastrar-usuario.tsx
├── src/
│   ├── components/
│   │   ├── Screen.tsx
│   │   ├── TopBar.tsx
│   │   ├── BottomNav.tsx
│   │   └── outros componentes visuais
│   ├── contexts/
│   │   └── AuthContext.tsx
│   ├── lib/
│   │   ├── supabase.ts
│   │   ├── theme.ts
│   │   ├── types.ts
│   │   └── alert.ts
│   └── ...
├── supabase/
│   ├── schema.sql
│   ├── triggers.sql
│   └── functions/
├── docs/
│   └── arquitetura.md
├── package.json
├── app.json
├── tsconfig.json
└── README.md
```

---

## Camadas da aplicação

### 1. Camada de navegação

A navegação é feita pelo Expo Router, com o arquivo raiz em [app/_layout.tsx](../app/_layout.tsx).

Esse layout:

- registra todas as telas do app
- encapsula a aplicação em AuthProvider
- desativa o header nativo para evitar duplicação com TopBar customizado

Isso deixa a navegação centralizada e mais previsível.

---

### 2. Camada de autenticação

A autenticação é controlada em [src/contexts/AuthContext.tsx](../src/contexts/AuthContext.tsx).

Esse contexto:

- obtém a sessão ativa do Supabase
- escuta mudanças de estado de autenticação
- busca o perfil do usuário em profiles
- mantém a role do usuário em memória
- expõe signIn e signOut para o restante da app

A ideia é simples: toda tela pode consumir useAuth() e saber se o usuário está autenticado e qual é o seu perfil.

---

### 3. Camada de cliente Supabase

O cliente do Supabase é configurado em [src/lib/supabase.ts](../src/lib/supabase.ts).

Nele:

- cria o cliente com URL e anon key
- configura persistência de sessão em AsyncStorage
- habilita refresh automático de token
- centraliza as chamadas ao banco em um único ponto

Esse padrão reduz duplicação e facilita manutenção.

---

### 4. Camada de UI e componentes reutilizáveis

Os componentes visuais compartilhados ficam em [src/components](../src/components).

Os mais importantes são:

- Screen: wrapper geral para telas
- TopBar: cabeçalho com botão de logout, opção de voltar e tema dark/light
- BottomNav: navegação inferior para a área da coordenação

A lógica visual também fica em [src/lib/theme.ts](../src/lib/theme.ts), que concentra cores e helpers de paleta.

---

## Modelo de papéis e permissões

O sistema é segmentado por role:

- professor
- coordenacao
- responsavel

Essa role está no modelo profiles, conforme definido em [supabase/schema.sql](../supabase/schema.sql).

### Fluxo de login

Ao abrir o app, [app/index.tsx](../app/index.tsx) redireciona para [app/login.tsx](../app/login.tsx).

Na tela de login:

- faz autenticação com e-mail e senha
- aguarda o carregamento do perfil
- redireciona para a área correta conforme a role do usuário

Exemplo:

- professor → /professor/turmas
- coordenacao → /coordenacao/painel
- responsavel → /responsavel/avisos

---

## Estrutura de domínio

Os tipos principais do sistema estão em [src/lib/types.ts](../src/lib/types.ts).

Eles representam:

- Profile
- Turma
- Aluno
- TipoOcorrencia
- Ocorrencia

Esses tipos ajudam a manter a aplicação tipada e mais segura durante o desenvolvimento.

---

## Banco de dados e segurança

O ponto mais importante da arquitetura está em [supabase/schema.sql](../supabase/schema.sql).

O banco define as tabelas:

- profiles
- turmas
- professor_turma
- alunos
- aluno_responsavel
- tipos_ocorrencia
- ocorrencias
- notificacoes

Além disso, ele cria funções auxiliares como:

- auth_role()
- professor_leciona_turma()
- responsavel_do_aluno()

Essas funções são usadas em políticas RLS para decidir quem pode ler, inserir, atualizar ou deletar registros.

### Regras principais de RLS

- professores só veem ocorrências das turmas que lecionam
- coordenação tem visão completa do sistema
- responsáveis só veem ocorrências dos próprios filhos
- a coordenação é responsável por cadastros e configurações de tipos

Esse é o ponto central da arquitetura: o banco é a camada de autorização real.

---

## Fluxo de dados típico

### Caso 1: professor registra ocorrência

1. professor faz login
2. app carrega seu perfil com role professor
3. professor acessa tela de registro
4. o app busca turmas e alunos permitidos
5. a query no Supabase respeita o RLS
6. a ocorrência é inserida somente se o professor realmente leciona para a turma

Isso garante que o app não seja usado para burlar regras do sistema.

### Caso 2: responsável vê alertas

1. responsável faz login
2. app carrega profile.role = responsavel
3. o app consulta ocorrências relacionadas aos filhos vinculados
4. o banco filtra apenas os dados do responsável autenticado

### Caso 3: coordenação monitora painel

1. coordenador acessa o painel
2. o app consulta as ocorrências recentes e indicadores
3. o banco permite tudo que a regra da coordenação exige
4. o painel agrega reincidência e tipos de ocorrência

---

## Arquitetura por perfis

### Perfil professor

Foco em acompanhar turmas e registrar ocorrências.

Arquivos principais:

- [app/professor/turmas.tsx](../app/professor/turmas.tsx)
- [app/professor/turma-detalhes.tsx](../app/professor/turma-detalhes.tsx)
- [app/professor/registro.tsx](../app/professor/registro.tsx)

### Perfil coordenação

Foco em gestão geral, visualização, cadastros e monitoramento.

Arquivos principais:

- [app/coordenacao/painel.tsx](../app/coordenacao/painel.tsx)
- [app/coordenacao/alunos.tsx](../app/coordenacao/alunos.tsx)
- [app/coordenacao/turmas.tsx](../app/coordenacao/turmas.tsx)
- [app/coordenacao/tipos-ocorrencia.tsx](../app/coordenacao/tipos-ocorrencia.tsx)
- [app/coordenacao/vinculos.tsx](../app/coordenacao/vinculos.tsx)

### Perfil responsável

Foco em receber avisos sobre ocorrências dos filhos.

Arquivo principal:

- [app/responsavel/avisos.tsx](../app/responsavel/avisos.tsx)

---

## Componentes visuais e UX

O projeto usa uma linguagem visual consistente em [src/lib/theme.ts](../src/lib/theme.ts), com:

- cores do sistema
- paleta para turmas
- helper corTipo para classificação de tipos de ocorrência

Isso cria uma identidade visual uniforme sem espalhar hardcoded styles em diversas telas.

---

## Pontos fortes da arquitetura

- separação clara entre app e banco
- autenticação centralizada
- autorização real no banco, não só na interface
- estrutura por perfil facilita evolução do produto
- uso de Supabase acelera desenvolvimento e reduz infraestrutura manual

---

## Pontos de atenção

- a URL e a anon key do Supabase estão hardcoded em [src/lib/supabase.ts](../src/lib/supabase.ts)
- idealmente essas credenciais devem estar em variáveis de ambiente
- o app ainda depende fortemente de um banco já configurado, então o ambiente precisa ser validado antes de rodar localmente

---

## Conclusão

A arquitetura do Zelo é organizada em torno de três pilares:

1. app mobile em React Native/Expo
2. contexto de autenticação compartilhado
3. banco PostgreSQL/Supabase com RLS como segurança e regra de negócio

Essa abordagem deixa o sistema robusto, fácil de escalar e alinhado com a lógica de gestão escolar e permissões por perfil.
