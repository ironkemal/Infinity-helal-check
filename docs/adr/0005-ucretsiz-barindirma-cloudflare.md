# API Cloudflare Workers'ta, veritabanı Cloudflare D1'de, ücretsiz planda çalışır

Proje sahibinin kendi sunucuları var, ancak bu küçük projenin onlara kurulmaması
istendi ve barındırmanın ücretsiz olması tercih edildi. Bu yüzden API Cloudflare
Workers'ta (Hono ile), veritabanı Cloudflare D1'de (SQLite), yönetim paneli ve
gizlilik politikası sayfası Cloudflare Pages'te çalışır. Panel girişini Cloudflare
Access sağlar. Ücretsiz plan günde 100.000 isteğe ve D1'de 5 GB depolamaya izin
veriyor. Bir tarama bir istek olduğu için bu sınır bu ölçekte yeterli. Uygulama
uyumuyor, yani ilk istekte bekleme yok. Bu karar ADR-0002'deki "Fastify + PostgreSQL
+ Docker" kısmının yerine geçer. TypeScript monorepo ve Expo kararı aynen geçerli.
Karar sahibi: proje sahibi (InfinityMade), 2026-12-13.

## Considered Options
- Kendi sunucular: maliyet yok ama proje sahibi istemiyor.
- Render ücretsiz web servisi + Neon/Supabase: Render'da servis boşta uyuyor, ilk
  tarama yavaş geliyor. Supabase ücretsiz projeyi 1 hafta işlem olmazsa durduruyor.
  Render'ın ücretsiz veritabanı 30 gün sonra siliniyor.
- Oracle Cloud Always Free sanal makine: ücretsiz ama yine bakımı gereken bir sunucu.

## Consequences
- Ücretsiz planda istek başına 10 ms CPU sınırı var. Kural motoru hızlı kalmalı;
  CI'da süre ölçülür. Sorgu başına 50 alt istek sınırı var.
- D1'de günlük satır okuma ve yazma sınırları var. Eylül 2026'dan beri aşılınca
  sorgular hata veriyor. Bu durumda Workers Paid planına (ayda 5 $) geçilir, kod değişmez.
- Fastify/Node'a özgü kütüphaneler kullanılamaz, Workers çalışma ortamına uygun
  kütüphaneler (Hono, Drizzle D1 sürücüsü) seçilir.
- Cloudflare'a bağımlılık oluşur. Hono ve SQLite sayesinde gerekirse başka bir
  ortama (Node + SQLite/Postgres) taşımak sınırlı işle mümkün.
