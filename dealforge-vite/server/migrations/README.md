# Migrations do servidor de suporte

## Ordem

1. `001_create_support_messages.sql` — tabela, índices e RLS já existentes.
2. `002_support_chat_pagination.sql` — RPCs de paginação para resumos de conversa e histórico individual.

A migration 002 não é aplicada automaticamente. Aplique-a manualmente no SQL Editor do Supabase ou por um fluxo de migration revisado, depois de confirmar/backup do ambiente e validar a migration em banco isolado. Não execute mudanças no banco remoto por este servidor nem pelo frontend.

## RPCs da migration 002

- `admin_list_support_conversations(limit, cursor, search)` identifica no banco a última mensagem de cada `user_id`, ordena pelo par `(created_at, id)` e só então aplica a página.
- `support_get_history_page(user_id, limit, cursor)` lê uma página estável, da mais recente para a mais antiga; o servidor calcula `hasMore`, entrega as mensagens em ordem cronológica e gera o próximo cursor.
- Ambas são `SECURITY INVOKER`, usam `search_path` fixo, e `EXECUTE` é revogado de `PUBLIC`, `anon` e `authenticated`, concedido somente a `service_role`. A identidade e o papel administrativo continuam validados pelo middleware Socket.IO antes da chamada.

Se a migration ainda não estiver aplicada, o servidor retorna uma mensagem apontando para `002_support_chat_pagination.sql`; nenhuma consulta alternativa carrega/agrega todo o histórico em memória.
