-- ============================================================
-- ZELO — Trigger de notificação automática
-- ============================================================
-- Regra de negócio: quando uma ocorrência é registrada e o TIPO
-- dela exige notificação imediata (ex: agressão), o sistema já
-- cria a notificação pendente para todos os responsáveis do aluno,
-- sem depender do app cliente decidir isso.
-- ============================================================

create or replace function fn_criar_notificacao_ocorrencia()
returns trigger
language plpgsql
security definer
as $$
declare
  v_notificacao_imediata boolean;
  v_responsavel record;
begin
  select notificacao_imediata into v_notificacao_imediata
  from tipos_ocorrencia
  where id = new.tipo_id;

  if v_notificacao_imediata then
    for v_responsavel in
      select responsavel_id from aluno_responsavel where aluno_id = new.aluno_id
    loop
      insert into notificacoes (ocorrencia_id, responsavel_id, canal, status)
      values (new.id, v_responsavel.responsavel_id, 'email', 'pendente');
    end loop;
  end if;

  return new;
end;
$$;

create trigger trg_notificacao_ocorrencia
  after insert on ocorrencias
  for each row
  execute function fn_criar_notificacao_ocorrencia();

-- ------------------------------------------------------------
-- Regra de reincidência: view que calcula quantas ocorrências
-- cada aluno teve nos últimos 30 dias, para o painel da
-- coordenação priorizar quem precisa de atenção.
-- ------------------------------------------------------------
create or replace view vw_reincidencia_30_dias as
select
  aluno_id,
  count(*) as total_ocorrencias,
  max(created_at) as ultima_ocorrencia
from ocorrencias
where created_at >= now() - interval '30 days'
group by aluno_id;
