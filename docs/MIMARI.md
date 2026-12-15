# Helal Scan — Mimari

Amaç: Marketteki bir ürünün barkodunu okutunca, içindekiler listesinde **haram** veya
**şüpheli** bir madde olup olmadığını reklamsız, hızlı ve gerekçesiyle göstermek.
Uygulama InfinityMade'in Google Play hesabından yayımlanacak ve **ağırlıklı olarak
Avrupa'da (önce Almanya)** kullanılacak (bkz. ADR-0006). Bu yüzden kararı ve ortak veriyi **sunucu** tutar.

> Uygulama bir **fetva değil, ön eleme aracıdır**. Her sonuç, hangi maddenin neden
> işaretlendiğini gösterir. Son karar kullanıcıya aittir.

Kararlar: [docs/adr](adr/) (barındırma: ADR-0005, Avrupa: ADR-0006) · İş planı: [docs/IS-TASLAGI.md](IS-TASLAGI.md)

---

## 1. Piyasadaki uygulamalar (Aralık 2026)

| Uygulama | Ne yapıyor | Not |
|---|---|---|
| Tayib | Barkod + OCR ile etiket okuma, mezhebe göre uyarı (Hanefi/Şafii/Maliki/Hanbeli) | Mezhep ayarı iyi bir fikir |
| Halalmi | Barkoddan helal durumu | |
| HalalScanApp | Barkod, AI ile etiket fotoğrafı analizi, E-kod sözlüğü | |
| Naqio | 427 E-kod/katkı maddelik veritabanı; içerik ve kesim (et) kararını ayrı veriyor | İçerik/kesim ayrımı iyi bir fikir |
| HalalSpot | Barkod tarayıcı | Premium paket 49,99 $ |
| Helal Arıyorum | Türkçe | |

Ortak noktaları:
- Hepsi üç parçaya dayanıyor: **ürün veritabanı**, **madde/E-kod kural listesi** ve
  ürün bulunamazsa **etiketten OCR/AI okuma**.
- Çoğunun reklamı ya da ücretli paketi var. Birçoğu "AI kararıdır, bağlayıcı değildir"
  uyarısı veriyor.
- Hiçbiri helal sertifikasını resmî bir kaynaktan otomatik doğrulamıyor (bkz. 4.3).

Bizim farkımız: reklam yok, hesap açmak gerekmiyor, kural listesi açık. Sonuç her
zaman gerekçesiyle geliyor ve kullanıcılar eksik ürünleri tamamlayabiliyor.

---

## 2. Genel mimari

```
┌──────── Mobil uygulama (Expo / React Native, TS) ────────┐
│ Barkod okuyucu · OCR (ML Kit, cihazda) · Sonuç ekranı     │
│ Geçmiş ve ayarlar (cihazda, SQLite) · Mezhep seçimi       │
└──────────────┬───────────────────────────────────────────┘
               │ HTTPS, JSON  (anonim cihaz anahtarı)
               ▼
┌──────── API (Cloudflare Workers + Hono, TS) ─────────────┐
│  /v1/products/:barkod   ürün + karar                      │
│  /v1/analyze            OCR metninden karar               │
│  /v1/contributions      eksik ürün/içerik gönderme        │
│  /v1/reports            "Sonuç yanlış" bildirimi           │
│                                                           │
│  ProductService ──▶ 1) kendi DB  2) OFF önbelleği          │
│                     3) Open Food Facts API (TTL ile)       │
│  Kural motoru (packages/engine) ◀── rules/*.json (git)     │
│  Hız sınırı · loglama (kişisel veri yok)                   │
└──────┬──────────────────────────┬────────────────────────┘
       ▼                          ▼
  Cloudflare D1 (SQLite)     Open Food Facts API
  (ürünler, OFF önbelleği,   (ODbL, dakikada 100 okuma)
   katkılar, bildirimler)
       ▲
┌──────┴── Yönetim paneli (Cloudflare Pages + Access) ──────┐
│ Katkı onayı · yanlış sonuç bildirimleri · ürün düzeltme    │
└───────────────────────────────────────────────────────────┘
```

### Sunucunun görevleri
1. **Tek doğru karar:** Kural motoru sunucuda çalışır. Kural listesi güncellenince
   uygulamayı yeniden yayımlamak gerekmez. Her karar `rulesVersion` taşır. Kurallar
   değişince önbellekteki kararlar yeniden hesaplanır.
2. **Ortak ürün verisi:** Bir kullanıcının okuttuğu ya da tamamladığı ürün herkese
   hızlı gelir. Open Food Facts (OFF) sorguları önbelleğe alınır, böylece OFF
   limitine takılmayız.
3. **Topluluk katkısı ve denetim:** Kullanıcılar eksik içindekiler metnini OCR ile
   gönderebilir. Gönderilen metin yönetim panelinde onaylanmadan "doğrulanmış" sayılmaz.
4. **Geri bildirim:** "Sonuç yanlış" bildirimleri panelde toplanır ve kural listesine
   dönüşür.
5. **Gizli anahtarlar:** İleride LLM gibi ücretli servisler eklenirse anahtarlar yalnız
   sunucuda durur.

### Cihazda kalanlar
- Kamera, barkod ve **OCR** cihazda yapılır. Sunucuya fotoğraf değil yalnız metin gider:
  daha hızlı, daha ucuz ve gizlilik açısından daha iyi.
- Tarama geçmişi ve ayarlar cihazda tutulur. Sunucuda kullanıcı hesabı yok.
- Son karar önbellekte tutulur, böylece internet yokken de en son sonuç görünür.

### Teknoloji

| Katman | Seçim | Gerekçe |
|---|---|---|
| Mobil | Expo (React Native) + TypeScript | Tek kodla Android (ve ileride iOS). EAS Build ile Play'e AAB. |
| Barkod / OCR | `expo-camera` / Google ML Kit Text Recognition | Ücretsiz, cihazda çalışıyor |
| API | Cloudflare Workers + Hono + TypeScript | Ücretsiz, uyumuyor, sunucu bakımı yok (bkz. ADR-0005) |
| Veritabanı | Cloudflare D1 (SQLite) + Drizzle ORM | Ücretsiz plan: 5 GB depolama; JSON alanlar metin olarak tutulur |
| Doğrulama | Zod şemaları (`packages/contracts`) | API sözleşmesini uygulama ve sunucu paylaşıyor |
| Barındırma | Cloudflare ücretsiz plan (`*.workers.dev`; istenirse kendi alan adı) | Yönetim paneli ve gizlilik politikası sayfası Cloudflare Pages'te |
| Mobil derleme | EAS Build ücretsiz plan (ayda 30 derleme) ya da GitHub Actions ile yerel derleme | |
| Test | Vitest; gerçek ürünlerle "golden" testler | |
| CI | GitHub Actions: test, tip kontrolü, imaj | |

---

## 3. API sözleşmesi (v1)

Kesin şema: `packages/contracts` (Zod). Kimlik doğrulama: Hesap yok. Uygulama ilk açılışta `POST /v1/devices` ile **anonim
cihaz anahtarı** alır. Bu anahtar yalnız hız sınırı ve kötüye kullanımı engellemek
için var. İleride Play Integrity ile güçlendirilebilir.

```
GET  /v1/products/:barcode?madhab=hanefi&meat=supheli&strict=1
200 {
  barcode, name, brand, imageUrl,
  source: "off" | "community" | "admin",
  dataQuality: "tam" | "eksik" | "yok",
  verdict: {
    status: "haram" | "supheli" | "temiz_gorunuyor" | "veri_yok",
    findings: [{ ruleId, name, code?, matchedText, span?, status, category,
                 reason, note?, sources[], reviewed }],
    certificate: { signal: "etiket" | "metin" | "yok", detail? },
    rulesVersion, engineVersion
  },
  ingredientsText, ingredientsLang, updatedAt,
  attribution: "Open Food Facts (ODbL)"
}
404 { barcode, verdict: { status: "veri_yok" }, canContribute: true }

POST /v1/analyze        { text, barcode?, madhab?, meat?, strict? } → verdict

POST /v1/contributions  { barcode, ingredientsText, name?, brand? } → 202
POST /v1/reports        { barcode, expected, message? }        → 202
GET  /v1/rules/meta     → { rulesVersion, updatedAt }
```

> **Sıkı mod varsayılan açıktır** (`strict=1`): kaynağı belirsiz maddeler (aroma, peynir altı suyu, peynir, şellak, enzim, belirsiz emülgatör…) şüpheli gösterilir. Kullanıcı ayarlardan kapatırsa (`strict=0`) bunlar yalnızca bilgi olarak görünür. Ürün verisi yoksa uygulama doğrudan içindekiler fotoğrafı ekranını açar.

---

## 4. Veri kaynakları

### 4.1 Open Food Facts
- `GET https://world.openfoodfacts.org/api/v2/product/{barkod}?fields=...`
- Kullanılacak alanlar: `product_name`, `brands`, `ingredients_text_tr`,
  `ingredients_text`, `ingredients_tags`, `additives_tags`, `labels_tags` (ör.
  `en:halal`), `ingredients_analysis_tags`, `image_front_url`, `last_modified_t`.
- Limitler: ürün okuma için dakikada 100, arama için dakikada 10 istek. Sunucudaki
  önbellek bu sınırın altında kalmayı sağlar (TTL 7 gün). İsteklerde açıklayıcı bir
  `User-Agent` gönderilir (`InfinityHelalCheck/1.0`).
- **Lisans (ODbL):** Atıf vermek ve paylaşımı aynı lisansla sürdürmek zorunlu.
  OFF verisi ile kendi verimiz ayrı tablolarda tutulur. Onaylı topluluk katkıları
  OFF'a geri gönderilir (bkz. ADR-0003).
- Kapsam: Almanya ve Fransa ürünlerinde OFF kapsamı Türkiye'den çok daha iyi. Türk marketlerindeki
  ithal ürünler (869 önekli) ve küçük markalarda eksikler olacak. Bu boşluğu OCR ve topluluk katkısı dolduracak.
- Dil sırası: `ingredients_text_de` → `_tr` → `_fr`/`_nl` → `_en` → `ingredients_text`.
  Motor kullanılan metnin dilini bilir ve o dilin kurallarını öne alır.

### 4.2 Kural listesi (asıl değer)
`rules/` klasöründe, git'te sürümlenen JSON dosyaları. Değişiklikler PR ile gelir,
CI'da şema ve golden testlerden geçer, sunucuyla birlikte yayına çıkar.

```jsonc
// rules/additives.json
{ "code": "E120", "names": ["karmin", "koşinil", "carmine", "cochineal"],
  "status": "haram", "reason": "Böcekten elde edilen kırmızı boya",
  "madhab": { "hanefi": "haram", "safii": "haram", "maliki": "supheli", "hanbeli": "haram" },
  "sources": ["GİMDES E-kod listesi", "OFF additives taxonomy"] }

// rules/ingredients.json
{ "id": "jelatin", "patterns": ["jelatin", "gelatin", "gelatine", "gélatine", "gelatina"],
  "status": "supheli", "reason": "Kaynağı belirtilmemişse domuz kaynaklı olabilir",
  "overrides": [ { "if_near": ["sığır", "rind", "beef", "bœuf", "balık", "fisch", "fish", "helal", "halal"], "status": "temiz_gorunuyor" },
                 { "if_near": ["domuz", "schwein", "pork", "porc", "varken"], "status": "haram" } ] }
```

İlk sürümün kapsamı:
- **Kesin haram:** domuz ve türevleri, E120 karmin, alkollü içecekler ve bunların maddeleri.
- **Şüpheli:** E441, E471, E472a–f, E473–E477, E422, E542, E631/E627/E635, E920,
  E904, peynir mayası/şirden, "aroma", vanilya ekstraktı, whey, hayvansal yağ.
- **Yanlış pozitif tuzakları (temiz sayılmalı):** "alkolsüz", "şeker alkolü",
  "bitkisel gliserin", "sığır jelatini", "mikrobiyal maya".
- **Almanca öncelikli eş anlamlılar (ilk sürümün asıl dili):** Schwein/Schweinefleisch,
  Schweinefett/Schmalz, Speck, Schinken, Schweinegelatine, Gelatine; Wein, Bier, Likör,
  Rum, Alkohol, Ethanol, Weingeist; (echtes) Karmin, Cochenille; Lab/tierisches Lab
  (peynir mayası), Molke (whey); Aroma/natürliches Aroma; „Mono- und Diglyceride von
  Speisefettsäuren"; L-Cystein; Schellack. Tuzaklar: „alkoholfrei", „Zuckeralkohol",
  „mikrobielles Lab", „Rindergelatine", „pflanzlich". „Weinessig/Branntweinessig"
  (sirke) çoğu görüşe göre sorun değil; bilgi notuyla gösterilir, mezhep tablosuyla ayarlanabilir.
- **Kesim (et) kararı ayrı:** Avrupa'da sertifikasız et ve tavuk ürünlerinde kesim
  şekli bilinmez. Motor "içerik" ve "kesim" kararını ayrı verir: et içeren
  (Rind, Hähnchen, Pute, Lamm…) ve helal sertifika sinyali olmayan ürün
  **ŞÜPHELİ (kesim belirsiz)** olur. Ehl-i kitap kesimi gibi görüş farkları ayardan seçilir.

Başlangıç kaynakları: OFF katkı taksonomisi, GİMDES ve benzeri kuruluşların E-kod
listeleri (her kayıtta kaynağı yazılır), marketten toplanan gerçek ürün metinleri.

### 4.3 Helal sertifikası
- Avrupa'da tek bir resmî helal otoritesi yok; Almanya'da ve AB'de çok sayıda özel
  sertifika kuruluşu çalışıyor. `rules/certifiers.json` dosyasında ülke, kuruluş adı,
  logo metni ve güvenilirlik notu tutulur. Liste elle derlenir ve yönetim panelinden güncellenir.
- Türkiye'den gelen ürünlerde sertifikaları **HAK** tarafından akredite edilen
  kuruluşlar (ör. GİMDES) veriyor. HAK kendisi ürün sertifikası vermiyor.
- Barkodla sorgulanabilen açık bir sertifikalı ürün veritabanı **bulunamadı**.
  Sertifika şu sinyallerden gelir: OFF `labels_tags`, OCR ile okunan "helal" ibaresi
  ve kuruluş adı, yönetim panelinde elle doğrulanan kayıt.
- Sahte logolar dolaştığı için sertifika sinyali **haram bir maddeyi asla temize
  çevirmez**, yalnız ek bilgi olarak gösterilir.

---

## 5. Kural motoru (`packages/engine`)

```
analyze(input: { ingredientsText?, additivesTags?, labelsTags? },
        settings: { madhab }) → Verdict
```
1. **Normalize:** Dile duyarlı küçük harf (Türkçe `İ→i`, `I→ı`; Almanca `ß→ss`, umlaut'lar
   hem korunur hem `ae/oe/ue` biçimiyle eşleşir), noktalama sadeleştirilir,
   parantez yapısı korunur ("jelatin (sığır)").
2. **E-kodlar:** `E\s?-?\d{3,4}[a-f]?` regex'i ve OFF `additives_tags`.
3. **Maddeler:** Kelime sınırına duyarlı arama, DE/TR/EN/FR/NL eş anlamlılar. Almanca
   bileşik kelimeler için alt dize eşleşmesi de yapılır ("Schweinegelatine" →
   Schwein + Gelatine). Önce olumsuzlama ve yanlış pozitif listesi kontrol edilir.
4. **Yakınlık kuralları:** Aynı parantez ya da öbek içindeki "sığır", "domuz" veya
   "helal" ifadesine göre durum değişir.
5. **Karar:** En kötü durum kazanır. Mezhep tablosu uygulanır.

Motor saf TypeScript'tir, G/Ç yapmaz. Sunucu kullanır. Uygulama da çevrimdışı
yedek olarak kullanabilir.

Sonuç durumları: 🔴 HARAM · 🟠 ŞÜPHELİ · 🟢 TEMİZ GÖRÜNÜYOR · ⚪ VERİ YOK.
"Helal" demiyoruz, "sorunlu madde bulunamadı" diyoruz.

---

## 6. Veritabanı (taslak)

| Tablo | İçerik |
|---|---|
| `off_cache` | barcode (PK), raw JSON (metin), fetched_at, off_last_modified |
| `products` | barcode (PK), name, brand, ingredients_text, source (community/admin), verified_by, updated_at |
| `verdicts` | barcode, madhab, rules_version, result JSON (metin), computed_at |
| `contributions` | id, barcode, ingredients_text, name, brand, device_id, status (bekliyor/onaylandi/reddedildi), created_at |
| `reports` | id, barcode, expected, message, device_id, status, created_at |
| `devices` | id, key_hash, created_at, last_seen_at, blocked |
| `admins` | id, email, password_hash / OAuth |

OFF verisi (`off_cache`) ile bizim verimiz (`products`) ayrı tutulur (ODbL).

---

## 7. Repo yapısı

```
/apps/mobile          Expo uygulaması
/apps/api             Cloudflare Worker (Hono) + wrangler.toml + D1 migration'ları
/apps/admin           Yönetim paneli (ilk sürümde API içinde basit sayfalar olabilir)
/packages/engine      Kural motoru + testler
/packages/contracts   Zod şemaları ve API tipleri
/rules                additives.json, ingredients.json, certifiers.json + şema
/rules/fixtures       Gerçek ürün metinleri + beklenen sonuçlar
/docs, /docs/adr      Mimari, kararlar
```
pnpm workspaces ile tek repo.

---

## 8. Yayın (Google Play, InfinityMade hesabı)

- EAS Build ile AAB. Paket adı önerisi: `com.infinitymade.helalscan` (ad: Helal Scan).
- Yayın yolu: Dahili test → Kapalı test → Üretim. (Kişisel geliştirici hesaplarında
  üretimden önce 12 test kullanıcısıyla 14 gün kapalı test zorunlu. Kurum hesapları
  bundan muaf. Play Console'da hesabın türünü kontrol edin.)
- **Veri güvenliği formu:** Hesap yok, konum ve reklam kimliği toplanmaz. Cihaz
  anahtarı, barkod ve isteğe bağlı içindekiler metni gönderilir.
- **GDPR (DSGVO):** Rastgele cihaz anahtarı ve IP adresi GDPR'da kişisel veri
  sayılabilir. Bu yüzden: IP saklanmaz, anahtarın yalnız özeti tutulur, veriler AB'de
  durur (D1 bölgesi Batı Avrupa), Cloudflare ile veri işleme sözleşmesi (DPA) kabul
  edilir. Almanca ve Türkçe gizlilik politikası (Datenschutzerklärung) ve şirket
  Almanya'da ise **Impressum** sayfası Cloudflare Pages'te yayımlanır. Hukukçu kontrolü önerilir.
- **AB Dijital Hizmetler Yasası (DSA):** Play Console'da "tacir" (trader) beyanı
  gerekiyor. Kurum hesabı için şirket iletişim bilgileri mağazada AB kullanıcılarına görünür.
- **Dil:** Uygulama arayüzü Türkçe ve Almanca (gerekirse İngilizce). Mağaza metni de iki dilde.
- Uygulamada "Veri: Open Food Facts (ODbL)" atfı ve "Bu bir fetva değildir" uyarısı yer alır.

---

## 9. Yol haritası

| Faz | Kapsam | Bitti sayılması için |
|---|---|---|
| **0** | Monorepo iskeleti, kural motoru, ilk kural listesi, golden testler, CI | 30 gerçek üründe beklenen sonuç |
| **1** | API: ürün sorgulama + OFF önbelleği + karar, D1, Workers'a yayın | `GET /v1/products/:barkod` canlıda 500 ms altında |
| **2** | Mobil MVP: barkod → API → sonuç ekranı, geçmiş, mezhep ayarı | Dahili testte 5 telefonda çalışıyor |
| **3** | OCR + `/v1/analyze` + katkı gönderme + yönetim paneli | Eksik ürün tamamlanıp onaylanabiliyor |
| **4** | Play kapalı test → üretim, gizlilik politikası, yanlış sonuç bildirimi | Play Store'da yayında |
| **5 (isteğe bağlı)** | LLM ile belirsiz metin yorumu (sunucuda), onaylı katkıları OFF'a gönderme | |

---

## 10. Riskler
- **Yanlış negatif (en tehlikelisi):** "VERİ YOK" ile "TEMİZ GÖRÜNÜYOR" kesin olarak
  ayrılır. Topluluk katkısı onaylanmadan "doğrulanmış" sayılmaz.
- **Kötüye kullanım:** Hız sınırı, cihaz engelleme ve katkı onayı.
- **Fıkhi farklılıklar:** Mezhep ayarı, kesim görüşü ayarı ve her kaydın kaynağı.
- **Almanca metin eşleştirme:** Bileşik kelimeler yanlış pozitif ve negatif üretebilir.
  Golden testlerin yarısı Alman market ürünlerinden seçilir.
- **Ücretsiz plan sınırları:** Günde 100.000 istek, istek başına 10 ms CPU, D1'de günlük satır okuma/yazma sınırı (Eylül 2026'dan beri aşılınca sorgular hata veriyor). Aşılırsa Workers Paid (ayda 5 $) planına geçilir, kod değişmez. Kurallar sunucuda değişmeden önbellekteki kararlar kullanılır, motor CPU ölçümü CI'da yapılır.
- **Yedekleme:** D1 Time Travel (ücretsiz planda 7 gün) + haftalık dışa aktarma (GitHub Actions).
- **Lisans:** OFF verisi ODbL. Kural listemiz ayrı lisanslanabilir.

## Kaynaklar
- Open Food Facts API: https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/
- OFF lisans/limitler: https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/
- OFF katkı taksonomisi: https://static.openfoodfacts.org/data/taxonomies/additives.json
- HAK akredite kuruluşlar: https://english.hak.gov.tr/accredited-hcabs
- D1 veri konumu: https://developers.cloudflare.com/d1/configuration/data-location/
- Tayib: https://huntscreens.com/products/tayib
- Naqio: https://apps.apple.com/sa/app/id6782854289
- HalalScanApp: https://apps.apple.com/tr/app/halalscanapp/id6768802385
