# Cadastro de usuário pela coordenação — Edge Function `criar-usuario`

Permite que a coordenação crie contas de professor e responsável direto
pelo app, sem precisar entrar no painel do Supabase.

## Por que precisa de Edge Function

Criar uma conta no Supabase Auth exige a **service role key** — uma
chave "mestre" que nunca pode ficar no código do app (qualquer pessoa
poderia abrir o app, achar a chave, e criar/apagar contas à vontade).
A Edge Function roda no servidor do Supabase, então a chave fica segura
lá, e o app só chama a função autenticado.

## Deploy

Você já tem o Supabase CLI instalado e logado (usado antes para a
função `send-notification`). Se ainda não tiver, veja
`supabase/functions/send-notification/README.md`.

```bash
supabase functions deploy criar-usuario
```

Diferente da `send-notification`, esta função **não precisa de nenhum
segredo extra** — ela usa `SUPABASE_URL`, `SUPABASE_ANON_KEY` e
`SUPABASE_SERVICE_ROLE_KEY`, que já ficam disponíveis automaticamente
em toda Edge Function.

## Testar

1. Logue no app como coordenação
2. Vá em **Cadastros → Cadastrar Usuário**
3. Escolha "Professor" ou "Responsável", preencha nome e e-mail (a
   senha provisória já vem preenchida, mas pode editar)
4. Toque em **Cadastrar**

Se der certo, aparece uma tela com o e-mail e a senha provisória —
repasse isso pra pessoa entrar no Zelo. Recomende trocar a senha no
primeiro acesso (o Zelo hoje não tem tela de "trocar senha" ainda —
isso fica pro backlog).

Depois de cadastrar um **responsável**, não esqueça de ir em
**Cadastros → Vínculos** para associá-lo ao(s) aluno(s) dele — a conta
sozinha não enxerga nada até esse vínculo existir.

## Segurança

A função confere, no servidor, se quem está chamando é mesmo
coordenação (lendo o `role` do chamador na tabela `profiles`) antes de
criar qualquer conta — mesmo que alguém tentasse chamar a função
diretamente (fora do app), sem ser coordenação a chamada é recusada
com erro 403.
