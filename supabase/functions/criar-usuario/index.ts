// ============================================================
// ZELO — Edge Function: criar-usuario
// ============================================================
// Cria um novo usuário (professor ou responsável) sem precisar
// mexer no painel do Supabase. Só funciona se quem está chamando
// já está logado como coordenação — a verificação é feita aqui
// dentro, no servidor, porque criar contas exige a service role
// key, que nunca pode ficar no código do app.
//
// Fluxo:
//   1. Confere quem está chamando (via token de sessão do app)
//   2. Confere que esse usuário é coordenação
//   3. Cria a conta no Supabase Auth (com senha provisória)
//   4. Cria a linha correspondente em `profiles`
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Não autenticado' }), {
        status: 401,
        headers: corsHeaders,
      });
    }

    // Cliente com o token de quem chamou, só para descobrir quem é.
    const supabaseComoChamador = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: chamador },
    } = await supabaseComoChamador.auth.getUser();

    if (!chamador) {
      return new Response(JSON.stringify({ error: 'Sessão inválida' }), { status: 401, headers: corsHeaders });
    }

    // Cliente com a service role, para operações administrativas.
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: perfilChamador } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', chamador.id)
      .single();

    if (perfilChamador?.role !== 'coordenacao') {
      return new Response(JSON.stringify({ error: 'Só a coordenação pode cadastrar usuários' }), {
        status: 403,
        headers: corsHeaders,
      });
    }

    const { nome, email, senha, role } = await req.json();

    if (!nome || !email || !senha || !['professor', 'responsavel'].includes(role)) {
      return new Response(JSON.stringify({ error: 'Dados inválidos' }), { status: 400, headers: corsHeaders });
    }

    const { data: novoUsuario, error: erroCriacao } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
    });

    if (erroCriacao || !novoUsuario.user) {
      return new Response(JSON.stringify({ error: erroCriacao?.message ?? 'Erro ao criar usuário' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const { error: erroPerfil } = await supabaseAdmin.from('profiles').insert({
      id: novoUsuario.user.id,
      nome,
      email,
      role,
    });

    if (erroPerfil) {
      // Se o perfil falhar, desfaz a criação do usuário no Auth para
      // não deixar uma conta "fantasma" sem perfil correspondente.
      await supabaseAdmin.auth.admin.deleteUser(novoUsuario.user.id);
      return new Response(JSON.stringify({ error: erroPerfil.message }), { status: 400, headers: corsHeaders });
    }

    return new Response(JSON.stringify({ success: true, id: novoUsuario.user.id }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders });
  }
});
