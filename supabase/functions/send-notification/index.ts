// ============================================================
// ZELO — Edge Function: send-notification
// ============================================================
// Disparada automaticamente por um Database Webhook do Supabase
// toda vez que uma linha é inserida em `notificacoes` (o trigger
// SQL já cria essa linha como "pendente" quando o tipo de
// ocorrência exige aviso imediato — ver supabase/triggers.sql).
//
// Esta função:
//   1. Recebe o payload do webhook (a notificação recém-criada)
//   2. Busca os dados relacionados (aluno, tipo de ocorrência,
//      e-mail do responsável) usando a service role key, que
//      ignora RLS — necessário porque essa é uma rotina de
//      backend, não uma ação de um usuário logado
//   3. Envia o e-mail via Resend (troque pelo provedor que preferir)
//   4. Atualiza o status da notificação para "enviado" ou "falhou"
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

interface WebhookPayload {
  type: 'INSERT';
  table: string;
  record: {
    id: string;
    ocorrencia_id: string;
    responsavel_id: string;
    canal: string;
    status: string;
  };
}

Deno.serve(async (req) => {
  try {
    const payload: WebhookPayload = await req.json();
    const notificacao = payload.record;

    // Busca os dados necessários para montar o e-mail.
    // Um único select com joins evita múltiplas idas ao banco.
    const { data: ocorrencia, error: erroOcorrencia } = await supabase
      .from('ocorrencias')
      .select('created_at, observacao, alunos(nome), tipos_ocorrencia(nome, gravidade)')
      .eq('id', notificacao.ocorrencia_id)
      .single();

    const { data: responsavel, error: erroResponsavel } = await supabase
      .from('profiles')
      .select('nome, email')
      .eq('id', notificacao.responsavel_id)
      .single();

    if (erroOcorrencia || erroResponsavel || !ocorrencia || !responsavel) {
      await marcarStatus(notificacao.id, 'falhou');
      return new Response(JSON.stringify({ error: 'Dados relacionados não encontrados' }), { status: 400 });
    }

    const aluno = (ocorrencia as any).alunos?.nome ?? 'aluno';
    const tipo = (ocorrencia as any).tipos_ocorrencia?.nome ?? 'ocorrência';
    const dataFormatada = new Date(ocorrencia.created_at).toLocaleString('pt-BR');

    const resposta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Zelo <avisos@seudominio.com>', // troque pelo domínio verificado no Resend
        to: responsavel.email,
        subject: `Zelo — aviso sobre ${aluno}`,
        html: `
          <p>Olá, ${responsavel.nome}.</p>
          <p>Registramos uma ocorrência para <strong>${aluno}</strong> em ${dataFormatada}:</p>
          <p><strong>${tipo}</strong></p>
          ${ocorrencia.observacao ? `<p>${ocorrencia.observacao}</p>` : ''}
          <p>Qualquer dúvida, procure a coordenação da escola.</p>
        `,
      }),
    });

    if (!resposta.ok) {
      await marcarStatus(notificacao.id, 'falhou');
      const erro = await resposta.text();
      return new Response(JSON.stringify({ error: erro }), { status: 500 });
    }

    await marcarStatus(notificacao.id, 'enviado');
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});

async function marcarStatus(notificacaoId: string, status: 'enviado' | 'falhou') {
  await supabase
    .from('notificacoes')
    .update({ status, enviado_em: status === 'enviado' ? new Date().toISOString() : null })
    .eq('id', notificacaoId);
}
