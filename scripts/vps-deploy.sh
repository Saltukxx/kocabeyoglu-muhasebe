#!/bin/bash
# VPS uzerinde ilk kurulum veya guncelleme
set -euo pipefail

if [ ! -f .env ]; then
  echo "HATA: .env dosyasi yok. Once: cp .env.docker.example .env"
  exit 1
fi

echo "Docker imaji derleniyor..."
docker compose build --no-cache

echo "Servisler baslatiliyor..."
docker compose up -d

echo ""
echo "Kurulum tamamlandi!"
echo "Uygulama: http://$(hostname -I | awk '{print $1}'):$(grep APP_PORT .env | cut -d= -f2 || echo 8080)/giris"
echo "Loglar: docker compose logs -f app"
