# Google Play hazırlığı — Helal Scan

Durum: 2026-12-15. Kod tarafı sağlam (kural doğrulama 105 kural / 0 hata, 337 test geçiyor,
tip kontrolü temiz). **Yayına engel olan eksikler kod dışı.**

## Kimlik
| Alan | Değer |
|---|---|
| Uygulama adı (cihazda) | Helal Scan |
| Play başlığı (≤30) | `Helal Scan: Halal E-Kod Check` |
| Paket adı | `com.infinitymade.helalscan` (ilk yüklemeden sonra değiştirilemez) |
| Kategori | Yiyecek ve İçecek |
| Diller | Türkçe (varsayılan), Almanca |

## Engelleyiciler (yayından önce şart)
- [x] **Gizlilik politikası ve Impressum sayfaları** (TR/DE) Worker'da hazır: `/privacy`, `/impressum` (`apps/api/src/legal.ts`). Uygulama bunlara bağlanıyor.
  - [ ] `apps/api/wrangler.toml` içinde `OPERATOR_NAME`, `OPERATOR_ADDRESS`, `OPERATOR_EMAIL` doldurulup `npx wrangler deploy` yapılmalı. Boşken sayfalar 503 döner (yer tutucu asla yayımlanmaz). Metni bir hukukçuya kontrol ettirin.
  - Play'e verilecek adres: `https://helal-check-api.ironkemal30.workers.dev/privacy`
- [x] **AAB üretimi**: `.github/workflows/android-aab.yml` (elle çalıştırılır, sürüm kodu = çalışma numarası, taslak Release'e koyar). Not: elle çalıştırma düğmesi yalnız dosya **varsayılan dalda** olunca görünür.
- [ ] **Yükleme anahtarı (upload key)**: aşağıdaki gibi üretip secret olarak ekleyin.
- [ ] **Fıkhi kontrol**: kurallar `reviewed: false`. Teknik engel değil ama "fetva değildir" uyarısı mağaza metninde de olmalı (aşağıda var).
- [ ] **Hesap türü**: kişisel geliştirici hesabıysa üretimden önce 12 test kullanıcısıyla 14 gün kapalı test zorunlu.
- [ ] **DSA tacir beyanı** + Impressum için şirket ülkesi/adresi.
- [ ] **Mağaza görselleri**: 512×512 ikon, 1024×500 öne çıkan görsel, en az 2 telefon ekran görüntüsü (TR ve DE).
- [ ] **Cihazda deneme**: barkod ve OCR akışları gerçek cihazda henüz uçtan uca denenmedi (IS-TASLAGI).

## Yükleme anahtarı
Kendi bilgisayarınızda (JDK gerekir) bir kez çalıştırın; dosyayı ve parolayı **iki ayrı güvenli yerde yedekleyin**:

```bash
keytool -genkeypair -v -keystore helal-scan-upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Helal Scan, O=InfinityMade"
```

```bash
base64 -w0 helal-scan-upload.jks > helal-scan-upload.b64
```

GitHub → Settings → Secrets and variables → Actions: `HELAL_KEYSTORE_B64` (b64 dosyasının içeriği),
`HELAL_KEYSTORE_PASSWORD`, `HELAL_KEY_ALIAS` = `upload`. Play Console'da **Play App Signing** açık kalsın
(Google uygulama imza anahtarını tutar; yükleme anahtarı kaybolursa sıfırlatılabilir).
Test APK iş akışı da bu secret'lar varsa aynı anahtarı kullanır.

## İlk yükleme adımları
1. Play Console → Uygulama oluştur: ad "Helal Scan", varsayılan dil Türkçe, ücretsiz, uygulama.
2. Actions → "Android AAB (Google Play)" → Run workflow → taslak Release'deki `.aab` dosyasını indir.
3. Test ve yayınla → Dahili test → yeni sürüm → AAB'yi yükle.
4. Uygulama içeriği: gizlilik politikası URL'si, reklam yok, içerik derecelendirmesi, hedef kitle (13+), veri güvenliği (aşağıda), haber uygulaması değil.
5. Mağaza kaydı: başlık, kısa/tam açıklama (aşağıda), ikon, öne çıkan görsel, ekran görüntüleri; Almanca çeviri ekle.
6. Kişisel hesapsa: kapalı test, 12 test kullanıcısı, 14 gün → üretim başvurusu.

## Not: paket adı değişti
Eski test APK'ları (`com.infinitymade.helalcheck`) yeni sürümle güncellenmez; telefondan kaldırıp yenisini kurun.
API adresi (`helal-check-api...workers.dev`) ve cihazdaki veritabanı adı bilerek değiştirilmedi.

## Mağaza metni — Türkçe
**Kısa açıklama (≤80):** Barkodu okut, içindekilerde haram veya şüpheli madde var mı anında gör.

**Tam açıklama:**
Helal Scan, marketteki ürünün barkodunu okuttuğunuzda içindekiler listesini ve E-kodlarını
(E120, E441, E471 …) inceler; haram ya da şüpheli maddeleri gerekçesiyle gösterir.

• Barkod tarama: Avrupa'daki milyonlarca ürün (Open Food Facts verisi)
• E-kod ve içerik analizi: jelatin, karmin, alkol, domuz kaynaklı katkılar
• Ürün kayıtlı değilse etiketi kamerayla okutun; analiz cihazda da çalışır
• Mezhep farkı gösterimi ve sıkı mod
• Türkçe ve Almanca arayüz
• Reklam yok, hesap yok, konum toplanmaz

Bu uygulama bir fetva değildir; ön eleme aracıdır. Kesin karar için helal sertifikasına
ve din âlimlerine başvurun. Veri: Open Food Facts (ODbL).

## Store-Text — Deutsch
**Kurzbeschreibung (≤80):** Barcode scannen und sofort sehen, ob Zutaten haram oder zweifelhaft sind.

**Vollständige Beschreibung:**
Helal Scan prüft beim Scannen des Barcodes die Zutatenliste und E-Nummern (E120, E441,
E471 …) und zeigt haram oder zweifelhafte Zutaten mit Begründung an.

• Barcode-Scanner für Millionen Produkte in Europa (Daten: Open Food Facts)
• Halal-Check von E-Nummern und Zutaten: Gelatine, Karmin, Alkohol, Schweinebestandteile
• Produkt nicht gefunden? Zutatenliste mit der Kamera lesen – Analyse auch offline
• Unterschiede zwischen Rechtsschulen, strenger Modus
• Deutsch und Türkisch
• Keine Werbung, kein Konto, kein Standort

Diese App ist keine Fatwa, sondern eine Vorprüfung. Für eine verbindliche Entscheidung
achten Sie auf Halal-Zertifikate. Daten: Open Food Facts (ODbL).

## Veri güvenliği formu (özet)
Toplanan: cihaz kimliği (rastgele anahtar, sunucuda özeti), uygulama etkinliği (barkod),
isteğe bağlı kullanıcı içeriği (içindekiler metni). Paylaşılmaz, aktarım şifreli, reklam yok,
konum yok. Silme talebi için iletişim e-postası gerekir.
