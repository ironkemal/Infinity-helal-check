# Infinity Helal Check — Mimari Taslağı

Amaç: Marketteki bir ürünün barkodunu okutunca, içindekiler listesinde **haram** veya
**şüpheli** bir madde olup olmadığını reklamsız, hızlı ve gerekçesiyle göstermek.

> Uygulama bir **fetva değil, ön eleme aracıdır**. Her sonuç, hangi maddenin neden
> işaretlendiğini gösterir. Son karar kullanıcıya aittir.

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
- Hepsi aynı üç parçaya dayanıyor: **ürün veritabanı** (barkoddan içindekiler
  listesine), **madde/E-kod kural listesi** ve **etiketten OCR/AI okuma** (ürün bulunamazsa).
- Çoğunun reklamı ya da ücretli paketi var. Birçoğu "AI kararıdır, bağlayıcı değildir"
  uyarısı veriyor.
- Hiçbiri Türkiye'deki helal sertifikalarını resmî bir kaynaktan otomatik doğrulamıyor,
  çünkü öyle açık bir kaynak yok (bkz. 3.3).

Bizim farkımız: reklam yok, hesap yok, her şey cihazda çalışıyor. Kural listesi açık
ve düzenlenebilir. Sonuç her zaman gerekçesiyle geliyor.

---

## 2. Genel mimari

İlk sürümde **sunucu yok**. Her şey telefonda çalışıyor ve internet yalnızca Open Food
Facts'ten ürün çekmek için kullanılıyor.

```
┌──────────────────────────── Mobil uygulama (Expo / React Native, TypeScript) ───┐
│                                                                                  │
│  [Kamera: barkod okuyucu] ──barkod──▶ ProductRepository                          │
│                                        1) Yerel önbellek (SQLite)                │
│                                        2) Open Food Facts API ──▶ önbelleğe yaz  │
│                                        3) Bulunamadı ──▶ [OCR: etiket fotoğrafı] │
│                                                │                                 │
│                                                ▼ içindekiler metni + E-kodlar     │
│                                   ┌─────────────────────────┐                    │
│                                   │  Kural motoru (engine)  │◀── rules/*.json    │
│                                   │  normalize → eşleştir → │    (uygulamaya     │
│                                   │  karar + gerekçeler     │     gömülü, OTA    │
│                                   └─────────────────────────┘     güncellenir)   │
│                                                │                                 │
│                                                ▼                                 │
│              Sonuç ekranı: HARAM / ŞÜPHELİ / TEMİZ GÖRÜNÜYOR / VERİ YOK           │
│              + işaretlenen maddeler, sebebi, kaynağı                             │
│              + Geçmiş, Kendi notlarım (yerel)                                    │
└──────────────────────────────────────────────────────────────────────────────────┘
                     │ (isteğe bağlı, Faz 4)
                     ▼
        Küçük sunucusuz proxy (Cloudflare Worker): LLM ile belirsiz metin analizi,
        kural listesi güncellemesi. API anahtarı telefonda durmaz.
```

### Neden bu yapı?
- **Gizlilik ve hız:** Taranan ürünler kimseye gönderilmiyor (yalnızca OFF'a barkod
  sorgusu gidiyor). İkinci taramada sonuç hemen geliyor.
- **Bakım maliyeti sıfır:** Sunucu, veritabanı ya da hesap yönetimi yok.
- **Test edilebilirlik:** Uygulamanın asıl değeri kural motorunda. Bu yüzden motor ayrı
  bir TypeScript paketi; UI'dan bağımsız birim testleriyle doğrulanabilir.

### Teknoloji seçimi

| Katman | Seçim | Gerekçe |
|---|---|---|
| Mobil | **Expo (React Native) + TypeScript** | Tek kod tabanıyla iOS ve Android. Kural motoru aynı dilde, ileride sunucuyla paylaşılabilir. |
| Barkod | `expo-camera` (EAN-13/EAN-8/UPC) | Yerleşik, ek ücret yok |
| OCR | Google ML Kit Text Recognition (cihaz üzerinde) | Ücretsiz, çevrimdışı, Türkçe Latin alfabesini okuyor |
| Yerel veri | `expo-sqlite` | Önbellek, geçmiş, kullanıcı notları |
| Kural verisi | Repoda JSON + şema doğrulama | Git ile sürümlenir, PR ile gözden geçirilir |
| Test | Vitest (motor), gerçek ürün örnekleriyle "golden" testler | |

(Alternatif olarak Flutter da olur. Expo'yu seçmemin sebebi kural motorunun TS olarak
paylaşılabilmesi.)

---

## 3. Veri kaynakları

### 3.1 Ürün verisi: Open Food Facts (ana kaynak)
- `GET https://world.openfoodfacts.org/api/v2/product/{barkod}?fields=...`
- Kullanılacak alanlar: `product_name`, `brands`, `ingredients_text_tr`,
  `ingredients_text` (yedek), `ingredients_tags`, `additives_tags`, `labels_tags`
  (ör. `en:halal`), `ingredients_analysis_tags` (vegan/vejetaryen bilgisi; domuz ya da
  hayvansal kaynağı yakalamaya yardımcı), `image_ingredients_url`.
- Limitler: ürün okuma için dakikada 100 istek, arama için dakikada 10 istek (IP başına).
  Kişisel kullanım için fazlasıyla yeterli. İsteklerde açıklayıcı bir `User-Agent`
  gönderilmeli (kişisel bilgi olmadan, ör. `InfinityHelalCheck/0.1`).
- Lisans: veri **ODbL** lisanslı, yani atıf vermek ve paylaşımı aynı lisansla sürdürmek
  gerekiyor. Uygulamada "Veri: Open Food Facts" atfı olacak. OFF verisini başka
  ürün veritabanlarıyla birleştirip kapalı tutmayacağız.
- **Zayıf yanı:** Türk ürünlerinin (869 ile başlayan barkodlar) kapsamı kısmi ve bazı
  ürünlerde Türkçe içindekiler metni yok. Bu boşluğu OCR dolduracak. Okunan metni
  OFF'a geri göndermek de mümkün (yazma istekleri sınırsız), böylece veritabanı zamanla
  gelişir.

### 3.2 Madde ve E-kod kural listesi (kendi verimiz, asıl değer burada)
`rules/` klasöründe sürümlü JSON dosyaları olacak:

```jsonc
// rules/additives.json
{ "code": "E120", "names": ["karmin", "koşinil", "carmine", "cochineal"],
  "status": "haram",            // haram | supheli | temiz
  "reason": "Böcekten elde edilen kırmızı boya",
  "madhab": { "hanefi": "haram", "safii": "haram", "maliki": "supheli", "hanbeli": "haram" },
  "sources": ["GİMDES E-kod listesi", "OFF additives taxonomy"] }

// rules/ingredients.json
{ "id": "jelatin", "patterns": ["jelatin", "gelatin", "gelatine"],
  "status": "supheli",
  "reason": "Kaynağı belirtilmemişse domuz kaynaklı olabilir",
  "overrides": [ { "if_near": ["sığır", "dana", "balık", "helal"], "status": "temiz_gorunuyor" },
                 { "if_near": ["domuz", "pork", "porc", "schwein"], "status": "haram" } ] }
```

İlk sürümün kapsamı (örnekler):
- **Kesin haram:** domuz ve türevleri (domuz yağı, lard, bacon, pork, Schwein),
  E120 karmin, alkollü içecekler (şarap, likör, bira, rom) ve bunların maddeleri.
- **Şüpheli (kaynağa bağlı):** E441 jelatin, E471/E472a–f/E473–E477 mono- ve
  digliseritler, E422 gliserol, E542 kemik fosfatı, E631/E627/E635, E920 L-sistein,
  E904 şellak, peynir mayası/şirden, "aroma" (alkol taşıyıcı olabilir), vanilya ekstraktı,
  whey (peynir mayasına bağlı), hayvansal yağ.
- **Yanlış pozitif tuzakları (motor bunları temiz saymalı):** "alkolsüz",
  "şeker alkolü" (sorbitol vb.), "bitkisel gliserin", "sığır jelatini",
  "mikrobiyal maya".

Başlangıç kaynakları:
- OFF katkı taksonomisi (`static.openfoodfacts.org/data/taxonomies/additives.json`),
  her E-kodun vegan/vejetaryen bilgisini içeriyor.
- GİMDES ve benzeri kuruluşların yayımladığı E-kod listeleri. Bunlar elle
  aktarılacak ve her kayıtta kaynağı yazılacak.
- Kendi testlerimiz: market ürünlerinden toplanan gerçek içindekiler metinleri.

### 3.3 Helal sertifikası
- Türkiye'de sertifikaları **HAK (Helal Akreditasyon Kurumu)** tarafından akredite
  edilen kuruluşlar veriyor (ör. GİMDES). HAK kendisi ürün sertifikası vermiyor.
- Araştırmamda sertifikalı ürünlerin **barkodla sorgulanabildiği açık bir veritabanı
  bulamadım.** Bu yüzden sertifika bilgisi şu sinyallerden geliyor:
  1. OFF `labels_tags` alanında `en:halal` ya da belirli bir sertifikacı etiketi
     (kullanıcıların girdiği veri, doğrulanmamış),
  2. OCR ile etiket üzerinde "helal" logosu ya da metni,
  3. Kullanıcının kendi işareti ("bu ürünün sertifikasını kontrol ettim").
- Sahte helal logoları dolaşımda (GİMDES bu konuda uyarı yaptı). Bu yüzden sertifika
  sinyali **kararı yalnızca güçlendirir, haram bir maddeyi asla temize çevirmez.**
- HAK'ın akredite kuruluş listesini uygulamaya gömüp logoda okunan kuruluşun listede
  olup olmadığını göstermek mümkün.

### 3.4 Ek sinyal: barkod öneki
869 ile başlayan barkod, firmanın GS1 Türkiye'ye kayıtlı olduğunu gösterir. Bu,
üretim yeri ya da helal olduğu anlamına gelmez. Bilgi olarak gösterilebilir ama
kararı etkilememeli.

---

## 4. Kural motoru

```
analyze(input: { ingredientsText?, additivesTags?, labelsTags?, ocrText? },
        settings: { madhab, strictness }) → Verdict
```

1. **Normalize:** Türkçe küçük harfe çevir (`İ→i`, `I→ı` doğru şekilde), aksanları
   ve noktalamayı sadeleştir, parantez içlerini koru (kaynak bilgisi genelde orada:
   "jelatin (sığır)").
2. **E-kodları çıkar:** `E\s?-?\d{3,4}[a-f]?` regex'i, ayrıca OFF `additives_tags`.
3. **Madde eşleştir:** Kelime sınırına duyarlı arama. TR, EN, DE ve FR eş anlamlıları
   (ithal ürünler için). Olumsuzlama ve yanlış pozitif listesi önce kontrol edilir.
4. **Yakınlık kuralları:** Aynı parantez ya da öbek içinde "sığır", "domuz" veya
   "helal" geçiyorsa durumu değiştir.
5. **Karar:** En kötü durum kazanır (haram > şüpheli > temiz). Mezhep ayarı
   `madhab` tablosundan okunur.
6. **Çıktı:** `{ status, findings: [{ term, matchedText, status, reason, source }],
   certificate: { signal, source }, dataQuality: "tam" | "eksik" | "yok" }`

Sonuç durumları:
- 🔴 **HARAM:** En az bir kesin haram madde var.
- 🟠 **ŞÜPHELİ:** Kaynağı belirsiz madde var. Hangisi ve neden, ekranda yazar.
- 🟢 **TEMİZ GÖRÜNÜYOR:** Bilinen sorunlu madde yok. Sertifika sinyali varsa ayrıca
  gösterilir. "Helal" demiyoruz, "sorunlu madde bulunamadı" diyoruz.
- ⚪ **VERİ YOK:** İçindekiler bilinmiyor; kullanıcı etiketin fotoğrafını çekmeye
  yönlendirilir.

---

## 5. Repo yapısı (öneri)

```
/app                 Expo uygulaması (ekranlar, kamera, OCR, SQLite)
/packages/engine     Kural motoru (saf TS, bağımlılıksız) + testler
/rules               additives.json, ingredients.json, certifiers.json + JSON şeması
/rules/fixtures      Gerçek ürünlerden içindekiler metinleri + beklenen sonuçlar
/docs                Bu belge, kaynaklar, katkı rehberi
```

---

## 6. Yol haritası

| Faz | Kapsam | Bitti sayılması için |
|---|---|---|
| **0** | Kural motoru + ilk kural listesi (~150 E-kod, ~60 madde) + golden testler | 30 gerçek üründe beklenen sonuç |
| **1 (MVP)** | Barkod → OFF → motor → sonuç ekranı, geçmiş, önbellek | Telefonda okutulan bir ürün 2 saniyede sonuç veriyor |
| **2** | Ürün bulunamazsa ya da içerik yoksa OCR ile etiket okuma | Barkodsuz/OFF'ta olmayan ürünlerde de sonuç |
| **3** | Mezhep ayarı, kullanıcı notları, OCR metnini OFF'a gönderme | |
| **4 (isteğe bağlı)** | Cloudflare Worker + LLM ile belirsiz metinlerin yorumu, kural listesinin OTA güncellenmesi | |

Dağıtım: Kişisel kullanım için Android'de APK (EAS Build) yeterli. iOS için TestFlight
ya da Apple Developer hesabı (yıllık ücretli) gerekiyor.

---

## 7. Riskler

- **Yanlış negatif (en tehlikelisi):** Eksik ya da yanlış içindekiler verisi. Bunun için
  "VERİ YOK" ile "TEMİZ GÖRÜNÜYOR" kesin olarak ayrılıyor ve OFF verisinin son
  güncellenme tarihi gösteriliyor.
- **Fıkhi farklılıklar:** Mezhep ayarı ve her kaydın kaynağının yazılması.
- **OFF kapsamı:** OCR ile doldurulacak, toplanan veri OFF'a geri gönderilecek.
- **Lisans:** OFF verisine ODbL atfı verilecek. Kural listemiz ayrı tutulup kendi
  lisansımızla yayımlanabilir.

## Kaynaklar
- Open Food Facts API: https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/
- OFF lisans/limitler: https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/
- OFF katkı taksonomisi: https://static.openfoodfacts.org/data/taxonomies/additives.json
- HAK akredite kuruluşlar: https://english.hak.gov.tr/accredited-hcabs
- Tayib: https://huntscreens.com/products/tayib
- Naqio: https://apps.apple.com/sa/app/id6782854289
- HalalScanApp: https://apps.apple.com/tr/app/halalscanapp/id6768802385
