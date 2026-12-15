# Halal Check (Infinity Helal Check)

Marketteki ürünün barkodunu okutunca içindekiler listesinde **haram** veya **şüpheli**
madde olup olmadığını gerekçesiyle gösteren, reklamsız uygulama. Avrupa (önce Almanya)
için; arayüz Türkçe ve Almanca.

> Bu bir fetva değil, ön eleme aracıdır. Kurallar henüz fıkhi kontrolden geçmedi
> (`reviewed: false`).

## Yapı
| Klasör | İçerik |
|---|---|
| `packages/engine` | Kural motoru (saf TypeScript, G/Ç yok) |
| `packages/contracts` | API v1 sözleşmesi (Zod) |
| `rules/` | E-kod ve madde kuralları (JSON), şema, doğrulama, golden test örnekleri |
| `apps/api` | Cloudflare Worker (Hono) + D1 |
| `apps/mobile` | Expo (React Native) Android uygulaması |
| `docs/` | Mimari, kararlar (ADR), iş taslağı |

## Geliştirme
```bash
corepack enable
pnpm install
pnpm validate:rules   # kural dosyalarını doğrula
pnpm typecheck
pnpm test
```

Ayrıntılar: [docs/MIMARI.md](docs/MIMARI.md) · [apps/api/README.md](apps/api/README.md) ·
[apps/mobile/README.md](apps/mobile/README.md)

Veri: [Open Food Facts](https://world.openfoodfacts.org) (ODbL).
