# Migrations do catálogo DealForge

## Migration administrativa de jogos

Arquivo: `migrations/20261207120000_admin_game_catalog.sql`.

### Efeitos

- Restringe as escritas diretas de `anon`/`authenticated` em `games`, relações, requisitos e ofertas; as gravações administrativas passam pelas RPCs protegidas.
- Remove a policy antiga que permitia INSERT em `games` a qualquer usuário autenticado.
- Restringe a leitura pública de `games` a jogos ativos, mantém leitura administrativa de ativos/inativos, permite leitura pública dos requisitos apenas de jogos ativos e leitura administrativa de todos os requisitos/ofertas. Ofertas públicas precisam estar ativas e não expiradas.
- Cria `is_current_user_admin()`, `admin_save_game(...)` e `admin_set_game_active(...)`. As RPCs validam `auth.uid()` e consultam `profiles.role` no banco. A função de gravação é `SECURITY DEFINER` para executar o conjunto de alterações atomicamente, usa `search_path` fixo, não aceita chamadas de `anon`/`public` e só concede EXECUTE a `authenticated`.
- Sincroniza `games.best_price` com a menor oferta ativa e ainda válida em BRL; não converte moedas.

### Pré-requisitos e aplicação manual

1. Faça backup do banco e confirme que ele pode ser restaurado antes de aplicar mudanças de policy/permissão.
2. Confirme no ambiente de destino que as tabelas/colunas, papéis Supabase (`anon`, `authenticated`) e `profiles(id, role)` correspondem aos metadados revisados.
3. Revise o SQL e a policy antiga `Authenticated users can insert games`. A migration não altera nem exclui jogos já cadastrados; as exclusões na RPC são limitadas às ofertas/requisitos/associações explicitamente removidos no formulário daquele jogo.
4. Aplique manualmente o arquivo no SQL Editor do Supabase ou por fluxo de migration revisado. Não execute via frontend nem use a chave `service_role` no navegador. Não há aplicação automática configurada neste repositório.
5. Após a aplicação, execute os testes funcionais usando um banco isolado e contas de teste com papéis `admin` e `user`; não use dados reais de produção como massa de teste.

As alterações de schema só entram em vigor depois dessa aplicação manual. Até lá, a interface administrativa não conseguirá gravar pelo novo fluxo RPC.

## Migration administrativa de lojas

Arquivo: `migrations/20261207130000_admin_stores.sql`.

- Adiciona índice único para `stores.slug`. Antes, verifica colisões existentes; se houver duplicatas, aborta sem apagar nem modificar registros. Resolva-as manualmente e reaplique.
- Revoga INSERT/UPDATE/DELETE diretos de `anon`/`authenticated` em `stores`; `admin_list_stores()`, `admin_store_stats(...)` e `admin_save_store(...)` validam `auth.uid()` e `profiles.role = 'admin'` no banco.
- As RPCs usam `SECURITY DEFINER` com `search_path` fixo e EXECUTE restrito a `authenticated`. A gravação lida com IDs identity/sequence ou, se não houver gerador, cria ID sob lock transacional.
- Métricas usam somente `offers`: total, `is_active = true` e jogos distintos. Não mede vendas, cliques ou receita; não calcula expiradas por não haver confirmação de interpretação de fuso.
- Não cria status de loja nem exclui lojas. Relações com ofertas/cupons permanecem intactas.

Faça backup antes da aplicação. Aplique depois da migration de jogos (`20261207120000_admin_game_catalog.sql`) por ordem de timestamp, em ambiente revisado, e teste em banco isolado. Nenhuma migration é aplicada automaticamente por este projeto.

## Migration de Jogar com Amigos

Arquivo: `migrations/20261207140000_game_multiplayer.sql`.

- Cria `public.game_multiplayer`, opcional 1:1 com `games`, com coop online/local, faixa de jogadores, status restrito de crossplay, grupos explícitos de `platforms`, notas públicas e referência interna.
- RLS permite leitura somente dos campos públicos pelo catálogo; `source_reference` não tem SELECT público. Escrita direta é revogada. `admin_list_game_multiplayer()` retorna a referência interna somente após validar admin; `admin_save_game_with_multiplayer(...)` executa o CRUD de jogo existente e a sincronização multiplayer na mesma transação.
- Ambas as RPCs administrativas validam `auth.uid()`/`profiles.role`, usam `SECURITY DEFINER` com `search_path` fixo e EXECUTE restrito a `authenticated`. Grupos aceitam apenas IDs de plataformas existentes e associadas ao jogo. Crossplay `unknown`/`not_supported` não aceita grupos.
- Faça backup e aplique manualmente em ordem de timestamp: `20261207120000_admin_game_catalog.sql`, `20261207130000_admin_stores.sql` (se ainda estiver pendente) e esta migration. O wrapper chama o RPC existente `admin_save_game`. O editor e a nova ferramenta dependem desta migration para carregar multiplayer; o catálogo público existente continua usando sua seleção-base. Nunca aplique pelo frontend.
- Não há dados de compatibilidade incluídos. Administradores precisam cadastrar manualmente modos, faixa de jogadores, status de crossplay e grupos curados; ausência continua significando desconhecido.

## Migration de escopo dos cupons por parceiro

Arquivo: `migrations/20261207150000_promo_codes_partner_scope.sql`.

- Habilita RLS em `promo_codes` e adiciona leitura administrativa completa usando `public.is_current_user_admin()`.
- Cria `public.is_current_user_partner()` com `SECURITY DEFINER` e `search_path` fixo para identificar o papel sem depender das policies de `profiles`.
- Adiciona uma policy permissiva de leitura pública (`anon`) somente para cupons com `is_active = true` e validade futura/ausente, com uma policy restritiva correspondente. Isso preserva a exibição de cupons na página inicial sem expor inativos ou expirados.
- Adiciona uma policy permissiva de leitura para contas autenticadas: apenas cupons com `is_active = true` e validade futura/ausente. Cupons inativos ou expirados ficam visíveis ao admin e ao próprio criador.
- Cria uma policy permissiva de SELECT para contas com papel `partner` lerem os próprios cupons, inclusive inativos/expirados, e uma policy restritiva que impede a leitura de cupons de outras contas mesmo diante de uma permissiva mais ampla existente.
- Adiciona uma policy de INSERT para o parceiro criar somente cupons com `created_by = auth.uid()`, preservando o fluxo atual de `CreatePromoModal`. Escritas administrativas continuam fora do escopo desta migration.
- Depende de `public.is_current_user_admin()` criada em `20261207120000_admin_game_catalog.sql`. Aplique depois dela, em ambiente revisado.
- O painel do parceiro também envia o filtro `created_by` usando o usuário retornado por `supabase.auth.getUser()`. O filtro do cliente melhora a interface, mas a fronteira de segurança é a policy no banco.
- Nenhuma migration é aplicada automaticamente. Enquanto esta migration estiver pendente, o painel do parceiro não deve ser considerado isolado por RLS, mesmo que a interface filtre os dados.

### Verificações manuais antes de aplicar

1. Confirme em `pg_policies` quais policies de SELECT/INSERT/UPDATE/DELETE já existem em `promo_codes`. A migration não remove policies de terceiros, mas habilita RLS; se a tabela ainda não tinha RLS, revise também as policy de escrita existentes antes de aplicar.
2. Confirme que `promo_codes.created_by` referencia o usuário autenticado nos cupons criados pelo painel. Registros antigos com `created_by` nulo não aparecerão para parceiros, mas continuam visíveis ao admin.
3. Teste em banco isolado com contas `admin`, `partner` e `user`: o parceiro não pode ler cupons de outro parceiro; o usuário lê apenas cupons ativos e válidos; o admin lê todos; o visitante anônimo lê apenas cupons ativos e válidos.
4. Verifique as policies de `promo_code_platforms` e `promo_code_stores`. O fluxo de criação insere vínculos nessas tabelas depois do cupom; se elas tiverem RLS sem policy de INSERT para o parceiro, a criação continuará falhando mesmo com a policy de `promo_codes` aplicada.
5. Faça backup antes da aplicação e não execute a migration pelo frontend nem com a chave `service_role` no navegador.
