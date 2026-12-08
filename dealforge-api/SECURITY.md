# Segurança da API .NET

## Estado atual

- A API .NET usa ASP.NET Core + EF Core + Npgsql e conecta ao PostgreSQL em ambiente local validado pelo responsável.
- Ela **não está integrada ao frontend**: o cliente React acessa o Supabase diretamente.
- Ela **não possui autenticação nem autorização configuradas** nesta etapa.
- Os controllers scaffoldados expõem operações de leitura e escrita sem `[Authorize]`.
- O model `User` contém `PasswordHash`; qualquer endpoint que serialize esse model pode expor um campo sensível se a API for publicada.

## Decisão desta etapa

Não implementar JWT nesta etapa e **não publicar a API .NET**. Ela deve permanecer restrita ao ambiente local ou a uma rede privada até que autenticação e autorização sejam implementadas e testadas.

CORS **não é** uma barreira de autorização. Ocultar a API do frontend também não a protege se ela estiver acessível publicamente.

## Caminho seguro antes de qualquer exposição pública

1. Confirmar que a API é realmente necessária. O fluxo atual do frontend usa Supabase diretamente.
2. Implementar validação de JWT do Supabase com issuer, audience e assinatura.
3. Derivar o papel do usuário de `profiles` no banco, nunca de um campo enviado pelo cliente.
4. Aplicar autorização por endpoint e validar ownership dos recursos.
5. Não retornar `PasswordHash`, tokens, metadados privados ou connection strings.
6. Não usar o model legado `User` como fonte de identidade; a fonte observada é Supabase Auth + `profiles`.
7. Manter a service role somente no servidor Node e nunca no navegador.
8. Reduzir a superfície: não mapear controllers de escrita desnecessários e não manter Swagger/Scalar acessível em produção sem controle.

## Situação dos testes

- A compilação da API pode ser verificada com `dotnet build`, mas isso não valida autenticação.
- Testes de autorização com tokens `user`, `partner` e `admin` não foram executados nesta etapa porque JWT não foi implementado.
- Testes de RLS não foram executados porque dependem de acesso ao Supabase e de contas de teste autorizadas.
