-- ============================================================
-- ZELO — Alternativa ao Database Webhook via pg_net
-- ============================================================
-- Use este script SE a tela Database → Webhooks não estiver
-- disponível no seu projeto (erro "schema supabase_functions
-- does not exist"). Ele recria o mesmo comportamento na mão:
-- uma trigger que, a cada INSERT em `notificacoes`, chama a
-- Edge Function `send-notification` via HTTP usando pg_net.
--
-- ANTES DE RODAR, substitua os dois placeholders abaixo:
--   SEU_PROJECT_REF  -> o código da sua URL do Supabase
--                       (ex: akszmxuaqxqrxaigkwmj)
--   SUA_ANON_KEY     -> Project Settings → API → anon public key
-- ============================================================

-- 1. Habilita a extensão que permite chamadas HTTP de dentro do Postgres
create extension if not exists pg_net with schema extensions;

-- 2. Função que dispara a chamada HTTP para a Edge Function
create or replace function fn_chamar_send_notification()
returns trigger
language plpgsql
security definer
as $$
begin
  perform net.http_post(
    url := 'https://SEU_PROJECT_REF.supabase.co/functions/v1/send-notification',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer SUA_ANON_KEY'
    ),
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', 'notificacoes',
      'record', to_jsonb(new)
    )
  );
  return new;
end;
$$;

-- 3. Trigger que aciona a função a cada nova notificação criada
drop trigger if exists trg_chamar_send_notification on notificacoes;

create trigger trg_chamar_send_notification
  after insert on notificacoes
  for each row
  execute function fn_chamar_send_notification();
