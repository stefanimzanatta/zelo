# Instruções de desenvolvimento — Zelo

Este arquivo orienta pessoas e agentes de IA que alteram este repositório. As
instruções valem para todo o projeto; se um diretório possuir outro
`AGENTS.md`, as regras mais específicas daquele diretório também devem ser
respeitadas.

## Contexto do projeto

O Zelo é um aplicativo mobile para registro e acompanhamento de ocorrências em
sala de aula. A stack principal é:

- React Native 0.74 com Expo SDK 51;
- Expo Router para navegação baseada em arquivos;
- TypeScript;
- Supabase Auth e PostgreSQL;
- Row Level Security (RLS) como camada efetiva de autorização;
- AsyncStorage para persistência da sessão;
- suporte a Android, iOS e web via React Native Web.

As telas ficam em `app/`, componentes e código compartilhado em `src/`, SQL e
Edge Functions em `supabase/`, e documentação em `docs/`.

## Regras essenciais

1. Preserve a arquitetura existente antes de introduzir uma abstração nova.
2. Mantenha o TypeScript estrito na prática: evite `any`, casts sem justificativa
   e tipos duplicados. Prefira atualizar `src/lib/types.ts` quando o domínio
   mudar.
3. Não coloque regras de autorização apenas na interface. Toda operação de
   dados precisa continuar protegida pelas policies RLS do Supabase.
4. Nunca commite tokens, senhas, service-role keys ou outros segredos. A chave
   `anon` pode ser usada no cliente somente com RLS corretamente configurado.
5. Faça alterações pequenas e focadas. Não reformate arquivos ou altere
   dependências sem necessidade para a tarefa.
6. Não sobrescreva mudanças locais existentes. Antes de editar, verifique o
   estado do Git e preserve arquivos modificados por outra pessoa.
7. Use textos e nomes consistentes com o domínio do projeto e mantenha a
   interface em português quando a tela já estiver em português.

## Organização do código

- `app/`: telas e rotas do Expo Router. O caminho do arquivo é parte da API de
  navegação; renomear uma tela pode quebrar links e redirecionamentos.
- `app/_layout.tsx`: layout raiz, providers e configuração global de navegação.
- `src/components/`: componentes reutilizáveis e focados em apresentação.
- `src/contexts/`: estado transversal, como autenticação e perfil.
- `src/lib/`: cliente Supabase, tipos de domínio, tema e utilitários.
- `supabase/`: schema, policies, triggers, migrações e Edge Functions.
- `docs/`: decisões e explicações da arquitetura.

Mantenha telas responsáveis por composição e fluxo da interface. Extraia
componentes quando houver repetição ou quando isso tornar a tela claramente
mais legível. Não transforme um componente simples em uma abstração genérica
prematura.

## Princípios arquiteturais

- **O banco é a autoridade de segurança.** A role em memória serve para
  navegação e experiência; autorização, integridade e isolamento de dados
  devem ser garantidos por RLS, constraints, funções SQL ou Edge Functions.
- **Fluxo por perfil.** Professor, coordenação e responsável têm áreas e
  responsabilidades distintas. Preserve os redirecionamentos e não misture
  regras de um perfil em telas de outro sem justificativa clara.
- **Composição antes de abstração.** As telas compõem fluxo, estado local e
  componentes de apresentação. Extraia apenas padrões reais e repetidos.
- **Fonte única para conceitos do domínio.** Tipos compartilhados ficam em
  `src/lib/types.ts`, tema em `src/lib/theme.ts` e sessão em
  `src/contexts/AuthContext.tsx`.
- **Consistência de dados no servidor.** Quando uma operação envolver várias
  entidades, notificações ou efeitos que não podem ser perdidos, prefira
  trigger, função SQL ou Edge Function a uma sequência frágil de chamadas no
  cliente.
- **Experiência previsível.** Toda operação assíncrona deve representar
  carregamento, vazio, erro, sucesso e submissão em andamento quando aplicável.

## Padrões do projeto

### Rotas e telas

- O caminho do arquivo em `app/` é uma API pública de navegação; trate
  renomeações como mudanças de contrato.
- `app/_layout.tsx` registra as rotas e fornece `AuthProvider`; mantenha o
  header nativo desativado quando a tela usar `TopBar`.
- Use `router`, `Link` e parâmetros do Expo Router conforme os padrões já
  existentes. Ao criar uma rota protegida, trate carregamento, sessão ausente,
  perfil ausente e role inválida.
- Telas devem coordenar busca, mutação e composição visual. Componentes em
  `src/components/` devem permanecer focados em apresentação e interação
  reutilizável, sem conhecer regras de autorização do banco.

### Autenticação

- Use `useAuth()` para obter `session`, `profile`, `loading`, `signIn` e
  `signOut`; não replique listeners ou consultas de perfil nas telas.
- O `AuthProvider` deve limpar listeners ao desmontar e manter o perfil
  sincronizado com a sessão atual.
- Após login, redirecione conforme `profile.role`; não use a role como
  substituta das policies RLS.

### Acesso a dados

- Use o cliente único de `src/lib/supabase.ts` e selecione somente as colunas
  necessárias.
- Em toda consulta ou mutação, examine `data` e `error`; uma resposta vazia
  não deve ser considerada sucesso sem uma decisão explícita.
- Para listas, carregue dados em `useEffect` com dependências corretas,
  controle desmontagem/concorrência e use `FlatList` quando o volume puder
  crescer.
- Para alterações de schema, mantenha SQL versionável em `supabase/`, revise a
  ordem de aplicação e sincronize tipos e documentação.

### RLS e papéis

- Ao alterar uma tabela, revise as policies de `SELECT`, `INSERT`, `UPDATE` e
  `DELETE` para os três papéis relevantes.
- Funções auxiliares usadas por RLS devem continuar restritas ao usuário
  autenticado, usar `SECURITY DEFINER` somente quando necessário e definir
  `search_path` de forma segura.
- Não crie uma policy ampla para corrigir erro de interface. Investigue a
  operação, o papel efetivo e a relação entre as entidades.
- Operações automáticas, como criação de notificações após uma ocorrência,
  devem permanecer no backend/banco quando a regra não puder depender do
  cliente.

### UI e estilo

- Use `Screen`, `TopBar`, `BottomNav` e os componentes visuais existentes antes
  de criar equivalentes.
- Use `StyleSheet.create` e tokens do tema; preserve a linguagem visual e os
  textos em português.
- Botões de mutação devem ser desabilitados durante submissão, impedir duplo
  envio e comunicar o resultado sem expor detalhes internos.
- Ações destrutivas devem exigir confirmação e refletir o estado real após a
  operação, inclusive quando o backend recusar por RLS.

## Boas práticas de React Native e Expo

- Use componentes nativos e APIs do Expo compatíveis com a versão já instalada;
  confirme a compatibilidade antes de adicionar uma biblioteca.
- Use `SafeAreaView`/`react-native-safe-area-context` nas áreas sujeitas a
  notch, barra de status e navegação do sistema.
- Prefira `StyleSheet.create` e o tema existente em `src/lib/theme.ts`. Evite
  estilos inline repetidos e valores de cor espalhados pelas telas.
- Garanta estados explícitos de carregamento, vazio, erro e sucesso para toda
  busca ou mutação assíncrona.
- Desabilite botões durante submissões, evite duplo envio e trate o resultado
  da operação de forma compreensível para a pessoa usuária.
- Use `KeyboardAvoidingView`, `ScrollView` ou `FlatList` conforme a necessidade
  da tela e teste formulários com teclado aberto.
- Para listas, use `FlatList` quando o volume puder crescer; forneça `keyExtractor`
  estável e evite criar funções ou objetos desnecessários em cada item.
- Não faça buscas, subscriptions ou timers diretamente no corpo do componente.
  Use `useEffect` com dependências corretas e faça cleanup ao desmontar.
- Não acople lógica de plataforma sem necessidade. Quando houver diferença real,
  use `Platform.OS` de forma localizada e teste Android, iOS e web quando
  afetados.
- Prefira `Link`, `router` e APIs do Expo Router já usadas no projeto. Preserve
  o fluxo de redirecionamento por papel de usuário.
- Para APIs nativas como câmera, imagens, notificações ou armazenamento,
  considere permissões negadas, cancelamento e indisponibilidade do recurso.

## Navegação e autenticação

- O estado de sessão e o perfil devem continuar centralizados em
  `src/contexts/AuthContext.tsx`.
- Consuma `useAuth()` em vez de duplicar lógica de sessão nas telas.
- Não confie somente na role mantida em memória para proteger dados; ela serve
  para experiência e navegação, enquanto a autorização real é feita pelo RLS.
- Ao adicionar uma rota protegida, defina claramente o comportamento para:
  sessão carregando, usuário não autenticado, perfil ausente e role inválida.
- Ao alterar rotas, atualize links, redirecionamentos e documentação relacionada.
- Remova listeners e subscriptions de autenticação quando o provider for
  desmontado.

## Supabase, dados e segurança

- Centralize o cliente em `src/lib/supabase.ts`; não crie clientes locais nas
  telas.
- Confira `data` e `error` em toda chamada ao Supabase. Não ignore erros nem
  trate resposta vazia como sucesso automaticamente.
- Se a mudança alterar tabelas, colunas, índices, triggers ou RLS, crie um SQL
  versionável em `supabase/` e documente a ordem de aplicação.
- Toda nova tabela ou operação sensível deve ter policies de `SELECT`, `INSERT`,
  `UPDATE` e `DELETE` coerentes com os papéis do sistema.
- Valide entradas no cliente para boa UX, mas mantenha a validação e a
  autorização necessárias no banco ou na Edge Function.
- Nunca use a service-role key no aplicativo. Segredos pertencem ao ambiente
  seguro da Edge Function ou do provedor de deploy.
- Evite expor dados pessoais em logs, alertas, URLs ou mensagens de erro.
- Para operações relacionadas, prefira transações, funções SQL ou Edge
  Functions quando a consistência não puder ser garantida por chamadas
  independentes do cliente.
- Ao alterar o modelo de dados, atualize `src/lib/types.ts`, SQL e
  `docs/arquitetura.md` quando a mudança for arquitetural.

## Estado, efeitos e performance

- Mantenha estado local para interação local e contexto apenas para estado
  realmente transversal. Evite criar contexto global para dados de uma única
  tela.
- Não use `useEffect` para valores derivados que podem ser calculados durante a
  renderização.
- Controle concorrência em buscas: impeça resultados antigos de sobrescreverem
  dados de uma seleção mais recente e ignore atualizações após desmontagem.
- Faça consultas específicas, selecione apenas colunas necessárias e evite
  buscar dados sensíveis ou grandes sem necessidade.
- Use memoização apenas quando houver um problema mensurável ou uma lista
  realmente pesada; priorize componentes simples e legíveis.
- Para imagens, trate dimensões, carregamento, falha e cache. Não carregue
  arquivos grandes sem necessidade.
- Não introduza polling ou subscriptions em tempo real sem definir cleanup,
  custo esperado e comportamento offline/erro.

## Acessibilidade e experiência

- Todo controle interativo deve ter `accessibilityLabel` ou texto visível claro;
  estados de erro, sucesso e carregamento devem ser anunciados de maneira
  compreensível.
- Garanta tamanho de toque adequado, contraste suficiente e foco lógico.
- Não dependa apenas de cor, ícone ou posição para comunicar estado.
- Respeite texto ampliado e diferentes tamanhos de tela; evite dimensões fixas
  que cortem conteúdo.
- Confirme ações destrutivas ou irreversíveis e permita recuperação quando
  possível.
- Mensagens para pessoas usuárias devem explicar o que aconteceu e qual ação
  pode ser tomada, sem expor detalhes internos do banco ou da infraestrutura.

## Qualidade e validação

Antes de concluir uma alteração:

1. Confira `git diff` e `git status` para garantir que somente os arquivos
   esperados foram alterados.
2. Execute `npx tsc --noEmit` quando a mudança envolver TypeScript, imports,
   props ou tipos.
3. Execute `npx expo start --web` ou o fluxo equivalente disponível quando a
   alteração envolver navegação ou renderização; valide também no dispositivo
   ou emulador quando houver API nativa.
4. Teste manualmente os caminhos de sucesso, carregamento, vazio, erro,
   logout e ausência de permissão afetados pela mudança.
5. Para alterações em SQL/RLS, revise as policies e teste com cada papel
   relevante: `professor`, `coordenacao` e `responsavel`.
6. Se algum comando não puder ser executado, informe o motivo e o que ainda
   precisa ser validado.

Comandos disponíveis atualmente:

```bash
npm install
npm start
npm run android
npm run ios
npm run web
npx tsc --noEmit
```

Não invente scripts de lint ou testes que ainda não existem. Se adicionar uma
ferramenta de qualidade, atualize `package.json` e esta documentação.

## Instruções para agentes de IA

Ao trabalhar neste repositório:

- Leia `README.md`, `docs/arquitetura.md` e os arquivos diretamente relacionados
  antes de propor uma solução.
- Pesquise padrões existentes com `rg` antes de criar componentes, helpers ou
  tipos novos.
- Explique suposições que possam afetar segurança, modelo de dados, navegação
  ou comportamento por plataforma.
- Implemente a menor mudança que resolva o pedido e não faça refatorações
  oportunistas.
- Não altere `package-lock.json`, dependências, schema ou policies sem que isso
  seja necessário para a tarefa.
- Nunca remova arquivos, dados ou mudanças do usuário sem autorização explícita.
- Não marque uma tarefa como concluída sem uma verificação proporcional ao
  risco; relate exatamente os comandos executados e eventuais limitações.
- Ao modificar regras de acesso, descreva no resumo quem pode ler, criar,
  atualizar e excluir os dados depois da alteração.
- Ao entregar, resuma arquivos alterados, comportamento implementado,
  validações realizadas e pendências conhecidas.

## Estilo de alterações

- Use nomes descritivos e consistentes com o código existente.
- Prefira funções pequenas, retornos antecipados e estados explícitos.
- Evite comentários que apenas repetem o código; documente decisões, restrições
  de segurança e comportamentos não óbvios.
- Mantenha imports organizados e elimine código morto introduzido pela alteração.
- Preserve compatibilidade com a versão de Expo/React Native declarada no
  `package.json`; upgrades de versão devem ser uma tarefa explícita e isolada.
