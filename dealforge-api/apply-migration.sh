#!/usr/bin/env bash
set -euo pipefail

# Script legado da API .NET.
#
# A connection string NÃO deve ser armazenada neste arquivo. Configure
# `ConnectionStrings:DefaultConnection` via .NET User Secrets ou pela
# variável de ambiente `ConnectionStrings__DefaultConnection`.
#
# A migration `InitialBaseline` está vazia. Executar este comando não cria
# o schema principal do Supabase nem aplica a migration SQL do servidor de
# suporte. Revise qualquer migration antes de executar.
#
# Uso manual, a partir de qualquer diretório:
#   ./dealforge-api/apply-migration.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

dotnet ef database update \
  --context AppDbContext \
  --project "$SCRIPT_DIR/dealforge-api.csproj" \
  --startup-project "$SCRIPT_DIR/dealforge-api.csproj"
