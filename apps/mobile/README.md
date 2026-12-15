# @helal/mobile — Helal Scan (Expo, Android öncelikli)

Expo SDK 58 + expo-router + TypeScript. Arayüz Türkçe ve Almanca. Hesap yok; ilk açılışta
`POST /v1/devices` ile anonim cihaz anahtarı alınır ve `expo-secure-store` içinde tutulur.

## Yapı

- `app/` — ekranlar: `(tabs)` Tara / Geçmiş / Ayarlar, `result/[barcode]`, `ocr`, `about`
- `src/api/client.ts` — `@helal/contracts` ile doğrulayan istemci (zaman aşımı 8 sn; hatalar: `offline`, `not_found`, `rate_limited`, `server`)
- `src/db/` — expo-sqlite: tarama geçmişi, son sonuç önbelleği (barkod + ayar anahtarı), ayarlar
- `src/i18n/` — `tr.ts`, `de.ts` (anahtar eşliği testle korunur)
- `src/lib/localAnalyze.ts` — internet yokken OCR metnini `@helal/engine` + `@helal/rules` ile cihazda analiz eder
- `metro.config.js` — monorepo kökünü izler, `@helal/*` çalışma alanı paketlerini çözer

## Geliştirme

```bash
pnpm install                      # repo kökünde
pnpm --filter @helal/mobile typecheck
pnpm --filter @helal/mobile test  # vitest, düz Node
```

API adresi `EXPO_PUBLIC_API_URL` ortam değişkeniyle verilir (varsayılan yer tutucu:
`https://helal-check-api.ironkemal30.workers.dev`):

```bash
cd apps/mobile
EXPO_PUBLIC_API_URL=https://api.ornek.workers.dev npx expo start
```

### Geliştirme derlemesi (dev build)

OCR (`@react-native-ml-kit/text-recognition`) yerel modül içerir; **Expo Go'da çalışmaz**,
geliştirme ya da üretim derlemesi gerekir. Expo Go'da OCR ekranı bir uyarı gösterir ve metni elle yazmaya izin verir.

```bash
npx expo run:android                      # yerelde (Android SDK gerekir)
# ya da
eas build --profile development --platform android   # APK, sonra: npx expo start --dev-client
```

Profiller (`eas.json`): `development` (developmentClient, apk), `preview` (apk), `production` (app-bundle / AAB).

## Google Play yayını

1. `eas build --profile production --platform android` (AAB üretir; `appVersionSource: remote` + `autoIncrement` sürüm kodunu artırır).
2. `eas submit --platform android --profile production` (Play servis hesabı JSON'u gerekir) ya da AAB'yi Play Console'a elle yükleyin.
3. Yayın yolu: **Dahili test → Kapalı test → Üretim**. Kişisel geliştirici hesaplarında üretimden önce 12 test kullanıcısıyla 14 gün kapalı test gerekir; kurum hesapları muaftır.
4. **Veri güvenliği formu:** hesap yok; konum ve reklam kimliği toplanmaz. Paylaşılan veri: cihaz anahtarı (cihaz kimliği, yalnız özeti saklanır), barkod, isteğe bağlı içindekiler metni (kullanıcı gönderirse). Fotoğraf gönderilmez. Veriler AB'de saklanır, aktarım şifrelidir.
5. **AB DSA:** Play Console'da "tacir (trader)" beyanını doldurun; iletişim bilgileri AB kullanıcılarına görünür.
6. Gizlilik politikası (TR/DE) ve Impressum URL'lerini yayımlayıp `app/about.tsx` içindeki `PRIVACY_URL` / `IMPRINT_URL` sabitlerini güncelleyin; mağaza kaydında da aynı URL'yi verin.
7. Mağaza metni Türkçe ve Almanca olmalı; "Bu bir fetva değildir" uyarısı ve "Veri: Open Food Facts (ODbL)" atfı uygulamada bulunur.

## Yapılacaklar

- `assets/` içine uygulama ikonu ve adaptive icon eklenip `app.config.ts`'e (`icon`, `android.adaptiveIcon`) bağlanmalı.
- Gizlilik/Impressum sayfaları Worker'da (`/privacy`, `/impressum`); işletmeci bilgileri `wrangler.toml`'da doldurulmalı.
