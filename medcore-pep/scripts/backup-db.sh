#!/usr/bin/env bash
# Backup do banco (pg_dump, formato custom) + arquivos cifrados, com retenção local.
# Uso: DATABASE_URL=... STORAGE_DIR=... ./scripts/backup-db.sh [pasta_destino]
set -euo pipefail
DEST="${1:-./backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$DEST"; chmod 700 "$DEST"
URL="${DATABASE_URL%%\?*}"
pg_dump --format=custom --no-owner --file "$DEST/medcore-$STAMP.dump" "$URL"
if [ -d "${STORAGE_DIR:-./storage-private}" ]; then
  tar -czf "$DEST/medcore-arquivos-$STAMP.tar.gz" -C "$(dirname "${STORAGE_DIR:-./storage-private}")" "$(basename "${STORAGE_DIR:-./storage-private}")"
fi
sha256sum "$DEST"/medcore-*"$STAMP"* > "$DEST/medcore-$STAMP.sha256"
# Mantém os 30 backups mais recentes (não toca em nada fora da pasta de destino).
ls -1t "$DEST"/medcore-*.dump 2>/dev/null | tail -n +31 | while read -r f; do s="${f##*/medcore-}"; s="${s%.dump}"; rm -f "$DEST"/medcore-*"$s"*; done
echo "Backup concluído: $DEST (carimbo $STAMP). Copie para local externo e cifrado."
