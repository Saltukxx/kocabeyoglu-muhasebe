#!/bin/sh
set -e

echo "Veritabani semasi uygulaniyor..."
TRIES=30
until node node_modules/prisma/build/index.js db push --schema=./prisma/schema.prisma --skip-generate; do
  TRIES=$((TRIES - 1))
  if [ "$TRIES" -le 0 ]; then
    echo "HATA: Veritabani baglantisi kurulamadi."
    exit 1
  fi
  echo "Tekrar deneniyor... ($TRIES deneme kaldi)"
  sleep 3
done

echo "Baslangic verileri yukleniyor..."
node node_modules/tsx/dist/cli.mjs prisma/seed.ts

echo "Uygulama baslatiliyor (port 3000)..."
exec node server.js
