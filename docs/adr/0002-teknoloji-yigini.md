# TypeScript monorepo: Expo (mobil), Fastify (API), PostgreSQL

Kural motoru hem sunucuda hem çevrimdışı yedek olarak uygulamada çalışacak. API
sözleşmesi de iki taraf arasında paylaşılacak. Bu yüzden tek dil (TypeScript) ve
pnpm workspaces ile tek repo seçildi: `apps/mobile` (Expo), `apps/api` (Node 22 +
Fastify), `packages/engine`, `packages/contracts` (Zod). Veritabanı PostgreSQL 16
(Drizzle ORM). API, Docker imajı olarak yayımlanır. Karar sahibi: proje sahibi
(InfinityMade), 2026-12-13. Barındırma yeri (VPS mi, yönetilen servis mi) henüz
seçilmedi, karar sahibi: ?

## Considered Options
- Flutter + ayrı bir backend dili: motor iki dilde yazılmak zorunda kalırdı.
- Supabase (hazır Postgres, kimlik doğrulama, REST): hızlı başlangıç sağlar ama kural
  motoru yine ayrı bir serviste çalışmalı. İleride barındırma seçeneği olarak değerlendirilebilir.
- NestJS: bu boyutta bir API için fazla ağır.

## Consequences
- Ekipte React Native / TypeScript bilgisi gerekir.
- Expo'nun yönetilen iş akışı yerel modül gerektiren ML Kit için "development build"
  ister (Expo Go ile çalışmaz).
- Docker imajı sayesinde barındırma kararı sonradan değiştirilebilir.
