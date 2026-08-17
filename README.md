# Zelo

Sistema de registro e acompanhamento de ocorrências em sala de aula.

## Stack
- React Native + Expo (Expo Router)
- Supabase (Auth + PostgreSQL + Row Level Security)

## Estrutura

```
zelo/
├── app/                      # Telas (Expo Router)
│   ├── _layout.tsx
│   ├── login.tsx
│   ├── professor/
│   │   ├── turmas.tsx        # Lista de turmas do professor
│   │   └── registro.tsx      # Registro rápido de ocorrência
│   ├── responsavel/
│   │   └── avisos.tsx        # Avisos filtrados pelo próprio filho (RLS)
│   └── coordenacao/
│       └── painel.tsx        # Painel agregado de reincidência
├── src/
│   ├── lib/
│   │   ├── supabase.ts       # Cliente Supabase
│   │   └── types.ts          # Tipos do domínio
│   └── contexts/
│       └── AuthContext.tsx   # Sessão + perfil do usuário logado
└── supabase/
    ├── schema.sql            # Tabelas + RLS (controle de acesso)
    └── triggers.sql          # Notificação automática + view de reincidência
```

## Setup

### 1. Banco de dados (Supabase)
1. Crie um projeto em https://supabase.com
2. No SQL Editor, rode `supabase/schema.sql`
3. Em seguida rode `supabase/triggers.sql`
4. Cadastre ao menos um usuário de cada papel via Supabase Auth, e crie a
   linha correspondente na tabela `profiles` (role: professor / coordenacao / responsavel)

### 2. App
```bash
npm install
```
Edite `src/lib/supabase.ts` com a URL e a chave anônima (`anon key`) do seu projeto Supabase.

```bash
npx expo start
```

## Regra de acesso (o "porquê" da API/RLS)
As regras de quem vê o quê **não vivem no código do app** — vivem como
Row Level Security no Postgres (ver `supabase/schema.sql`). Isso significa
que mesmo que alguém tente burlar o app (engenharia reversa, chamada direta
à API), o banco recusa a consulta se o usuário não tiver permissão. É a
mesma lógica de uma API dedicada, só que implementada via policies do
Supabase em vez de endpoints customizados.

## Próximos passos (Sprints 2, 3 e Final)
- ✅ Disparo real de e-mail (Edge Function `send-notification` — ver `supabase/functions/send-notification/README.md`)
- CRUD de turmas/tipos de ocorrência pela coordenação
- Relatório em PDF por aluno
- Tela de cadastro de vínculo aluno-responsável (coordenação)
- Modo offline (cache local + sincronização)
