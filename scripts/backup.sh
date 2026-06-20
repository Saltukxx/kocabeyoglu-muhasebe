#!/bin/sh
# PostgreSQL yedekleme — Docker VPS veya yerel kullanım
# Kullanım: DATABASE_URL=postgresql://... ./scripts/backup.sh

set -e

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
FILENAME="kocabeyoglu_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

if [ -z "$DATABASE_URL" ]; then
  echo "HATA: DATABASE_URL tanımlı değil"
  exit 1
fi

echo "Yedek alınıyor: $BACKUP_DIR/$FILENAME"
pg_dump "$DATABASE_URL" | gzip > "$BACKUP_DIR/$FILENAME"

# 30 günden eski yedekleri sil
find "$BACKUP_DIR" -name "kocabeyoglu_*.sql.gz" -mtime +30 -delete 2>/dev/null || true

echo "Yedek tamamlandı: $BACKUP_DIR/$FILENAME"
