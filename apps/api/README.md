# @helal/api: Cloudflare Workers API

Hono + D1 (Drizzle). Sözleşme: `packages/contracts`. Mimari: `docs/MIMARI.md`, ADR-0003..0006.

## Yerel geliştirme

```sh
cd apps/api
npx wrangler d1 migrations apply helal-db --local   # yerel D1'e şemayı kurar
npx wrangler dev                                    # http://localhost:8787
```

Deneme:

```sh
KEY=$(curl -s -X POST localhost:8787/v1/devices | jq -r .deviceKey)
curl -H "x-device-key: $KEY" "localhost:8787/v1/products/4001686301012?madhab=hanefi"
curl -H "x-device-key: $KEY" -H 'content-type: application/json' \
  -d '{"text":"Zucker, Gelatine"}' localhost:8787/v1/analyze
```

Testler ve tip kontrolü: `pnpm test`, `pnpm typecheck`.

## Yayına alma

1. `npx wrangler d1 create helal-db --location=weur` (veri AB'de kalır, ADR-0006).
2. Çıktıdaki `database_id` değerini `wrangler.toml` içindeki yer tutucunun yerine yazın.
3. `npx wrangler d1 migrations apply helal-db --remote`
4. `npx wrangler deploy`

## Yönetim API'si (Cloudflare Access)

`/admin/v1/*` yalnız geçerli bir Cloudflare Access belirteciyle çalışır
(`Cf-Access-Jwt-Assertion`, RS256, JWKS: `https://<ekip>/cdn-cgi/access/certs`).

1. Zero Trust > Access > Applications: Self-hosted uygulama ekleyin. Alan adı Worker
   adresiniz, yol `/admin/v1*`. Politika: yalnız yönetici e-postaları.
2. Uygulamanın **Audience (AUD) etiketini** kopyalayın.
3. `wrangler.toml` içinde `ACCESS_TEAM_DOMAIN` (ör. `ekip.cloudflareaccess.com`) ve
   `ACCESS_AUD` değerlerini doldurup yeniden dağıtın. `ACCESS_TEAM_DOMAIN` boşsa
   admin rotaları 503 döner.

Rotalar: `GET /admin/v1/contributions?status=bekliyor`,
`POST /admin/v1/contributions/:id/approve|reject`, `GET /admin/v1/reports?status=acik`,
`POST /admin/v1/reports/:id/close`. Onay, katkıyı `products` tablosuna yazar
(`verified_by` = Access e-postası).

## Ücretsiz plan notları

- Kararlar istek başına hesaplanır, D1'e yazılmaz. Tarama başına yazma yalnız OFF
  önbelleği ıskalandığında 1 satırdır (7 gün TTL, bulunamayanlar 1 gün).
- Cihaz anahtarı doğrulaması modül belleğinde 10 dk önbelleğe alınır (D1 okuması
  azalır). `last_seen` güncellenmez. Engelleme en geç 10 dk içinde etkili olur.
- OFF yanıtı ayrıca Cache API'de (1 gün) tutulur.
- Hız sınırı `RATE_LIMITER` bağlamasıyla (cihaz başına 60 istek / 60 sn). Bağlama
  yoksa kod sınırlama yapmadan çalışır.
- Günlüklerde IP ve cihaz anahtarı tutulmaz.
- Sınırlar: günde 100.000 istek, istek başına 10 ms CPU, D1 günlük satır
  okuma/yazma. Aşılırsa Workers Paid planına geçilir, kod değişmez.

## Canlı ortam (2026-12-13)
- Adres: https://helal-check-api.ironkemal30.workers.dev
- D1: `helal-db` (bölge WEUR), kimlik `wrangler.toml` içinde.
- Yeniden yükleme: Workers Scripts:Edit, D1:Edit, Account Settings:Read, Memberships:Read, User Details:Read
  izinli bir token ile `CLOUDFLARE_API_TOKEN=... npx wrangler deploy`.
- Yönetim uçları (`/admin/v1`) Cloudflare Access ayarlanana kadar 503 döner.
