# Notificação real — Edge Function `send-notification`

Hoje o trigger SQL (`triggers.sql`) só **cria o registro** em `notificacoes`
com status `pendente`. Esta Edge Function é quem efetivamente **envia o
e-mail** e atualiza o status para `enviado` ou `falhou`.

## Arquitetura

```
professor registra ocorrência
        ↓
trigger SQL cria notificação "pendente" (se o tipo exigir aviso imediato)
        ↓
Database Webhook do Supabase detecta o INSERT em `notificacoes`
        ↓
chama esta Edge Function via HTTP
        ↓
função busca aluno/tipo/responsável, envia e-mail (Resend), atualiza status
```

## Pré-requisitos

- [Supabase CLI](https://supabase.com/docs/guides/cli) instalado (`npm install -g supabase`)
- Conta no [Resend](https://resend.com) (tem plano gratuito) — ou troque pelo provedor de e-mail que preferir (SendGrid, Postmark etc.), ajustando o `fetch` dentro do `index.ts`
- Um domínio verificado no Resend (ou use o domínio de teste deles pra começar)

## Passo a passo

### 1. Login e link do projeto
```bash
supabase login
supabase link --project-ref SEU_PROJECT_REF
```
(o `PROJECT_REF` aparece na URL do seu projeto no Supabase, ex: `akszmxuaqxqrxaigkwmj`)

### 2. Configurar o segredo do Resend
```bash
supabase secrets set RESEND_API_KEY=sua_chave_aqui
```
`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` já ficam disponíveis automaticamente dentro de toda Edge Function — não precisa configurar esses dois.

### 3. Deploy da função
```bash
supabase functions deploy send-notification
```

### 4. Criar o Database Webhook
No painel do Supabase:
1. Vá em **Database → Webhooks → Create a new hook**
2. Nome: `notificar-responsavel`
3. Tabela: `notificacoes`
4. Evento: apenas **Insert**
5. Tipo: **Supabase Edge Functions**
6. Selecione a função `send-notification`
7. Salve

### 5. Testar
Registre uma ocorrência de um tipo com `notificacao_imediata = true` pelo app.
Confira em **Edge Functions → send-notification → Logs** se a execução
aconteceu, e na tabela `notificacoes` se o `status` mudou para `enviado`.

## Ajustar o remetente
No `index.ts`, troque:
```ts
from: 'Zelo <avisos@seudominio.com>',
```
pelo seu domínio verificado no Resend. Enquanto não verificar um domínio
próprio, o Resend permite enviar de `onboarding@resend.dev` só para o
e-mail cadastrado na sua conta — útil pra testar antes de configurar DNS.

## Retentativa de falhas (melhoria futura)
Hoje, se o envio falhar, o status vira `falhou` e fica assim — não há
retentativa automática. Uma extensão possível é um cron job (Supabase
Scheduled Functions ou `pg_cron`) que roda a cada N minutos, busca
notificações com `status = 'falhou'` e tenta reenviar.
