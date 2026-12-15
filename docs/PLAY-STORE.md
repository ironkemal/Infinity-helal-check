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
- [ ] **Gizlilik politikası ve Impressum URL'leri**: `apps/mobile/app/about.tsx` içinde hâlâ `https://example.com/...`. Play, gizlilik politikası URL'si olmadan kamera izni isteyen uygulamayı reddeder.
- [ ] **Yükleme anahtarı (upload key)**: Play'e giden AAB kalıcı bir anahtarla imzalanmalı. CI'daki otomatik üretilen anahtar 7 gün kullanılmazsa siliniyor; `HELAL_KEYSTORE_B64` / `HELAL_KEYSTORE_PASSWORD` / `HELAL_KEY_ALIAS` secret'ları tanımlanmalı ve anahtar güvenli yerde yedeklenmeli. Play App Signing açılmalı.
- [ ] **AAB üretimi**: CI yalnız APK (`assembleRelease`) üretiyor. Play için `bundleRelease` (AAB) adımı ya da `eas build --profile production` gerekli.
- [ ] **Fıkhi kontrol**: kurallar `reviewed: false`. Teknik engel değil ama "fetva değildir" uyarısı mağaza metninde de olmalı (aşağıda var).
- [ ] **Hesap türü**: kişisel geliştirici hesabıysa üretimden önce 12 test kullanıcısıyla 14 gün kapalı test zorunlu.
- [ ] **DSA tacir beyanı** + Impressum için şirket ülkesi/adresi.
- [ ] **Mağaza görselleri**: 512×512 ikon, 1024×500 öne çıkan görsel, en az 2 telefon ekran görüntüsü (TR ve DE).
- [ ] **Cihazda deneme**: barkod ve OCR akışları gerçek cihazda henüz uçtan uca denenmedi (IS-TASLAGI).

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
