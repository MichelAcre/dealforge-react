# Status das Migrations - DealForge API

## Estado atual

- Provider da API .NET: **PostgreSQL via Npgsql**.
- A conexão foi validada localmente pelo responsável pelo projeto.
- A connection string não é versionada. Configure-a com .NET User Secrets ou com a variável de ambiente `ConnectionStrings__DefaultConnection`.
- Nenhuma migration é aplicada automaticamente por este repositório.

## Migrations realmente presentes

1. `20261127122558_InitialBaseline.cs`
   - `Up` e `Down` estão vazios.
   - É apenas um baseline; não cria tabelas, colunas, índices ou constraints.

Não existe a migration `CreateSchema` mencionada em versões anteriores deste documento. Também não há migration EF versionada contendo o schema completo da aplicação.

## Schema e modelo EF

O `AppDbContext` declara os modelos `Users`, `Games`, `Offers`, `Reviews`, `Stores`, `Genres`, `Platforms`, `Favorites`, `SystemRequirements`, `GameGenres` e `GamePlatforms`, mas isso **não comprova** que essas tabelas existam no PostgreSQL com o formato esperado. O schema principal do Supabase é gerenciado fora das migrations EF deste repositório.

Divergências conhecidas que impedem tratar o modelo EF como fonte de verdade:

- O modelo EF usa `games.name`; o frontend consulta `games.title`.
- O modelo EF usa uma tabela `users` com `password_hash`; a identidade real do frontend é Supabase Auth + `profiles`.
- Os controllers estão scaffoldados e não possuem autenticação/autorização nesta etapa.

Consulte `dealforge-api/SECURITY.md` antes de publicar ou integrar a API.

## Como aplicar manualmente

A conexão deve estar configurada previamente por User Secrets ou variável de ambiente. Nunca coloque a connection string em `appsettings.json` ou em arquivo versionado.

```bash
# A partir da raiz do repositório
./dealforge-api/apply-migration.sh
```

Ou, explicitamente:

```bash
cd dealforge-api
dotnet ef database update --context AppDbContext
```

Como `InitialBaseline` está vazia, esse comando não deve ser usado para criar o schema principal. Revise as migrations e o ambiente antes de executar qualquer atualização.

## Migration SQL do servidor de suporte

O servidor Node possui migrations separadas:

- `dealforge-vite/server/migrations/001_create_support_messages.sql`

Ela cria `public.support_messages`, habilita RLS, revoga acesso de `anon` e `authenticated` e concede acesso somente a `service_role`. Não há `CREATE POLICY` nesse arquivo; o acesso é intencionalmente feito pelo servidor Node, que valida o JWT e usa a credencial privada. Essa migration não é aplicada automaticamente e não faz parte do EF.

- `dealforge-vite/server/migrations/002_support_chat_pagination.sql`

Adiciona o suporte à paginação do histórico de suporte usada pelo servidor Node. Também não é aplicada automaticamente.

## Migrations SQL do Supabase (pendentes)

Estas migrations ficam em `supabase/migrations` e **não foram aplicadas** por este repositório. A ordem de execução deve seguir os timestamps:

1. `20261207120000_admin_game_catalog.sql`
   - Cria `public.is_current_user_admin()` e as RPCs administrativas do catálogo de jogos.
   - Restringe a leitura pública a jogos ativos e revoga escrita direta nas tabelas do catálogo.

2. `20261207130000_admin_stores.sql`
   - Cria as RPCs administrativas de lojas e o índice único de `stores.slug`.
   - Falha de forma explícita se houver slugs duplicados; a resolução é manual.

3. `20261207140000_game_multiplayer.sql`
   - Cria `public.game_multiplayer`, com constraints de faixa de jogadores e crossplay.
   - Depende de `public.games` existente e deve ser aplicada depois da migration 20261207120000.

4. `20261207150000_promo_codes_partner_scope.sql`
   - Cria `public.is_current_user_partner()` e as policies de cupons para admin, parceiro, usuário autenticado e público.
   - Depende de `public.is_current_user_admin()` da migration 20261207120000.

Nenhuma dessas migrations foi executada automaticamente e o resultado delas não foi validado em banco local neste repositório. Aplicar em ambiente isolado e revisar as policies existentes antes de usar em produção.

## Credenciais

Este documento e `apply-migration.sh` não contêm credenciais. O valor legado que existia no script foi removido. A presença histórica de uma credencial em arquivos versionados exige rotação pelo responsável, independentemente da limpeza do conteúdo atual; não presuma que outras contas ou segredos antigos foram revogados.
