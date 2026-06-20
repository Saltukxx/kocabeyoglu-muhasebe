# Kocabeyoğlu Tekstil Muhasebe

Web tabanlı stok, cari (alacak/verecek) ve kasa yönetim uygulaması.

## Özellikler

- Ana sayfa özet kartları ve hızlı işlem butonları
- Stok yönetimi (metre, kg, adet, top)
- Cari hesaplar ve hareket geçmişi
- Satış / alış fişleri
- Tahsilat / ödeme ve kasa takibi
- Raporlar (PDF ve CSV export)
- Tek kullanıcılı giriş

## Yerel Geliştirme (SQLite)

```bash
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Tarayıcıda: **http://localhost:3001/giris**

**Varsayılan giriş:**
- E-posta: `admin@kocabeyoglu.com`
- Şifre: `kocabeyoglu123`

> Yerel geliştirme portu **3001** (3000 doluysa çakışmaz).

## VPS Kurulumu (Docker + PostgreSQL)

### 1. Sunucuya projeyi alın

```bash
git clone <repo-url> kocabeyoglu-muhasebe
cd kocabeyoglu-muhasebe
```

### 2. Ortam dosyasını hazırlayın

```bash
cp .env.docker.example .env
nano .env
```

| Değişken | Açıklama |
|----------|----------|
| `APP_PORT` | Dış port (varsayılan `8080`) |
| `POSTGRES_PASSWORD` | Veritabanı şifresi |
| `AUTH_SECRET` | Oturum anahtarı (uzun rastgele) |
| `ADMIN_EMAIL` | Giriş e-postası |
| `ADMIN_PASSWORD` | Giriş şifresi |

### 3. Docker ile başlatın

```bash
chmod +x scripts/vps-deploy.sh   # Linux VPS
./scripts/vps-deploy.sh
```

veya manuel:

```bash
docker compose up -d --build
```

Uygulama: **http://SUNUCU-IP:8080/giris** (APP_PORT değerine göre değişir)

### 4. Yararlı komutlar

```bash
# Logları izle
docker compose logs -f app

# Yeniden başlat
docker compose up -d --build

# Durdur
docker compose down

# Veritabanı dahil tamamen sil (dikkat!)
docker compose down -v
```

### 5. HTTPS (önerilen)

VPS'te Nginx veya Caddy ile `8080` portunu reverse proxy yapın. Örnek Caddy:

```
muhasebe.ornekdomain.com {
    reverse_proxy localhost:8080
}
```

## Ortam Değişkenleri (Yerel)

`.env.example` dosyasını `.env` olarak kopyalayın:

| Değişken | Açıklama |
|----------|----------|
| `DATABASE_URL` | SQLite (`file:./dev.db`) |
| `AUTH_SECRET` | Oturum şifreleme anahtarı |
| `ADMIN_EMAIL` | İlk kullanıcı e-postası |
| `ADMIN_PASSWORD` | İlk kullanıcı şifresi |

## Teknolojiler

- Next.js 16 (App Router, standalone)
- Prisma ORM
- Tailwind CSS
- SQLite (yerel) / PostgreSQL (Docker VPS)
