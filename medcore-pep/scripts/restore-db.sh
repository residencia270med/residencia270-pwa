#!/usr/bin/env bash
# Restaura um backup em um banco NOVO e vazio (nunca sobrescreve o banco em uso).
# Uso: ./scripts/restore-db.sh arquivo.dump postgresql://usuario:senha@host:5432/banco_novo
set -euo pipefail
[ $# -eq 2 ] || { echo "Uso: $0 arquivo.dump URL_DO_BANCO_NOVO"; exit 1; }
count=$(psql "$2" -tAc "select count(*) from information_schema.tables where table_schema='public'")
[ "$count" = "0" ] || { echo "Recusado: o banco de destino não está vazio."; exit 1; }
pg_restore --no-owner --dbname "$2" "$1"
echo "Restauração concluída. Confira com: DATABASE_URL=$2 npx prisma migrate status"
