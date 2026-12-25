# Google Play — Halal Check (`com.infinitymade.helalcheck`)

Play Console'daki her soru için cevabımız ve bir satır gerekçe. Konsol **Almanca**; düğme/menü adları ekrandaki gibi.
Şablon: `Desktop/claude/infinityfiles/docs/google-play.md`. Bir soru burada yoksa "Gerçekler"den türet, buraya tarihle ekle.
Uygulama değişirse (yeni izin, hesap, reklam, fotoğraf gönderimi…) önce bu dosyayı ve gizlilik sayfasını güncelle.

## Durum (15.12.2026, akşam)
**İncelemeye GÖNDERİLDİ** (13 değişiklik, Produktion release 15 (0.1.0), 30 ülke: AB + TR + CH + GB). Google incelemesi genelde ≤7 gün; sonucu `Veröffentlichungen – Übersicht` ve e-posta ile gelir.
Tüm App-Inhalte, Kategorie (Essen & Trinken), Kontakt, Store-Eintrag (en-US/de-DE/tr-TR), AAB (yükleme anahtarıyla imzalı) tamam.
Mağaza görselleri `docs/store/` (üreten betik: `gen.py`; **ekran görüntüleri kod arayüzünden üretilmiş taslak — gerçek cihaz görüntüleriyle değiştirilmesi önerilir**; de-DE listesi şimdilik TR görüntüleri devralıyor).
Beklerken kalanlar:
- [x] Yükleme anahtarı + GitHub secret'ları (15.12.2026; anahtar `Documents\HalalCheck-imza`, şifre `sifre.txt` → KeePassXC'ye taşı)
- [x] Gizlilik politikası yayında; Impressum zaten vardı (`/impressum.html`); `about.tsx` güncellendi
- [x] Mağaza görselleri yüklendi (simge, öne çıkan, 5 telefon ekranı); 7"/10" tablet ekranları yok (zorunlu değil)
- [ ] Kurallar fıkhi kontrolden geçmedi (`reviewed: false`) — uygulamada "fetva değildir" uyarısı var; yayından önce kontrol önerilir
- [ ] İlk imzalı AAB'yi gerçek cihazda dene (kamera, OCR, sonuç ekranı)

## 0. Gerçekler (cevapların dayanağı — 15.12.2026'da koddan)
| Konu | Durum |
|---|---|
| Hesap / giriş | Yok. İlk açılışta `POST /v1/devices` ile rastgele anonim cihaz anahtarı; sunucuda yalnız özeti (hash) tutulur. |
| Reklam | Yok, reklam SDK'sı yok, `AD_ID` yok. |
| Sunucu | Kendi API'miz: Cloudflare Workers + D1, veri AB'de (weur). IP ve cihaz anahtarı günlüklenmez. |
| Sunucuya giden | Cihaz anahtarı, okutulan barkod, ayarlar (mezhep vb.), isteğe bağlı: OCR ile okunan/elle yazılan içindekiler metni, katkı (ürün adı/marka/metin), hata bildirimi metni. **Fotoğraf gönderilmez** (OCR cihazda). |
| Üçüncü taraf veri | Ürün bilgisi Open Food Facts'ten **sunucumuz** çeker (kullanıcı verisi OFF'a gitmez). ML Kit metin tanıma cihazda çalışır; Google'a tanılama verisi gönderir (bkz. Infinity File §0). |
| İzinler | `CAMERA` (barkod + içindekiler etiketi). `RECORD_AUDIO` engelli. `INTERNET`. Konum, kişiler, depolama **yok**. |
| Hedef API | Expo SDK 58 → targetSdk 36. |
| Dil | Arayüz TR + DE. Mağaza: en-US (varsayılan), de-DE, tr-TR. |
| Yayıncı | Organizasyon hesabı **InfinityMade** → 12 kişi/14 gün kapalı test yok, doğrudan Produktion. |

## 1. Yayın dosyası (AAB) ve imza
- CI (`.github/workflows/android-apk.yml`) her push'ta APK (test) + `halal-check-<N>.aab` üretir; ikisi de GitHub sürümü
  `apk-<N>`'e eklenir (Actions artifact'i `halal-check-aab` de). `versionCode` = çalıştırma numarası.
- AAB yalnız `HELAL_KEYSTORE_B64` secret'ı varsa yükleme anahtarıyla imzalanır; yoksa logda
  "imzalı DEĞİL" uyarısı çıkar → o AAB **yüklenmez**.
- Yükleme anahtarı üretme (Kemal, bir kez, PowerShell; şifreyi KeePassXC'de sakla):
  ```powershell
  mkdir "$env:USERPROFILE\Documents\HalalCheck-imza"; cd "$env:USERPROFILE\Documents\HalalCheck-imza"
  keytool -genkeypair -storetype PKCS12 -keystore upload.p12 -alias upload -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=InfinityMade, O=InfinityMade, C=DE"
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\upload.p12")) | gh secret set HELAL_KEYSTORE_B64 -R ironkemal/Infinity-helal-check
  gh secret set HELAL_KEYSTORE_PASSWORD -R ironkemal/Infinity-helal-check
  gh secret set HELAL_KEY_ALIAS -R ironkemal/Infinity-helal-check --body upload
  ```
  (`keytool` Java ister; yoksa Android Studio'nun `jbr\bin\keytool.exe`'si.)
- İlk yüklemede App-Signatur: **Von Google generierten Schlüssel verwenden** (Play App Signing).

## 2. App erstellen (geri alınamaz alanlar ⚠️)
| Alan | Cevap |
|---|---|
| App-Name | `Halal Check: Barcode Scanner` |
| Standardsprache | Englisch (USA) – en-US |
| App oder Spiel | App |
| Kostenlos oder kostenpflichtig | Kostenlos ⚠️ |
| Paketname | `com.infinitymade.helalcheck` ⚠️ (AAB'deki ile birebir; değişmez) |
| Programmrichtlinien / Exportbestimmungen | ✅ / ✅ (yalnız HTTPS) |

## 3. App-Inhalte
| Görev | Cevap | Gerekçe |
|---|---|---|
| Datenschutzerklärung | `https://infinitymade.de/halal-check-datenschutz.html` (yayında, 15.12.2026) | Gönderimden önce 200 dönmeli |
| Anmeldedaten | Alle Funktionen ohne besonderen Zugriff | Hesap yok |
| Anzeigen | Nein | |
| Einstufung des Inhalts | Alle anderen App-Typen; **Teilen von Benutzerinhalten → Nein** (katkılar herkese açık profil/sohbet değil, yalnız ürün verisi; yönetici onaylar). Online-Inhalte → Nein. Rest Nein. | |
| Zielgruppe | 13–15, 16–17, 18+ | Genel araç |
| Behörden / Finanz / Gesundheit | Nein / keine / keine | Helal kontrolü sağlık iddiası değil |
| Händlerstatus | Hesaptaki durum devralınır | |
| Werbe-ID | Nein | |

## 4. Datensicherheit
**Schritt 2:** Daten erhoben/geteilt → **Ja** · Verschlüsselt → **Ja** · Konto → **kein Konto** · Externe Konten → **Nein** ·
Löschanfrage → isteğe bağlı (gizlilik sayfasında e-posta ile silme: support@infinitymade.de).

**Schritt 3 – Datentypen** (yalnız bunlar ✅):
| Tür | Neden | Erhoben/geteilt | Erforderlich? | Zweck |
|---|---|---|---|---|
| **Geräte- oder andere IDs** | anonim cihaz anahtarı (+ ML Kit kurulum kimliği) | Erhoben | Erforderlich | App-Funktionen, Betrugsprävention/Sicherheit, Analysen (ML Kit) |
| **App-Aktivitäten → Sonstige nutzergenerierte Inhalte** | gönderilen içindekiler metni, katkı, hata bildirimi | Erhoben | **Optional** | App-Funktionen |
| **App-Aktivitäten → In-App-Suchanfragen** | okutulan barkod | Erhoben | Erforderlich | App-Funktionen |
| **App-Informationen und -Leistung → Diagnosedaten** | ML Kit telemetrisi | Erhoben | Erforderlich | Analysen |

Hepsinde: geteilt ❌ (Cloudflare ve Google işleyicidir), sitzungsspezifisch → Nein.
Fotos ❌ (cihazdan çıkmaz), Standort ❌, Personenbezogene Daten ❌.

## 5. Play Store-Einstellungen
Kategorie: **Essen & Trinken** · Tags: Lebensmittel, Einkaufen · E-Mail `support@infinitymade.de` · Website `https://infinitymade.de`.

## 6. Store-Eintrag
Başlık ≤30, kısa açıklama ≤80. Başlıkta "free/kostenlos/best/#1" **yasak** (Play meta veri politikası).
| Dil | App-Name | Kurze Beschreibung |
|---|---|---|
| en-US | `Halal Check: Barcode Scanner` | `Scan a barcode: haram & doubtful ingredients and E-numbers, with reasons.` |
| de-DE | `Halal Check: Scanner E-Nummern` | `Barcode scannen: haram & zweifelhafte Zutaten und E-Nummern mit Begründung.` |
| tr-TR | `Halal Check: Helal Barkod Tara` | `Barkodu okut: helal mi? Haram ve şüpheli içerik, E-kodlar gerekçesiyle.` |

Uzun açıklamada geçmesi gereken: reklamsız, hesapsız, ücretsiz; Almanya/Avrupa marketleri; mezhep ayarı (Hanefi, Şafii,
Maliki, Hanbeli); OCR ile içindekiler okuma; E-kod listesi; "Bu bir fetva değildir"; "Veri: Open Food Facts (ODbL)".
Tr-TR açıklamada "helal" kelimesi, de-DE'de "halal", "E-Nummern", "Zutaten" geçmeli (arama).

### Uzun açıklama — en-US (varsayılan)
```
Halal Check reads the ingredient list and E-numbers (E120, E441, E471 …) of a product when you scan its barcode, and shows haram or doubtful ingredients with the reason.

• Barcode scanner for millions of products sold in Germany and Europe (data: Open Food Facts)
• Checks E-numbers and ingredients: gelatine, carmine, alcohol, pork-derived additives and more
• Product not found? Read the ingredient label with your camera – the analysis also works offline
• School of thought setting (Hanafi, Shafi'i, Maliki, Hanbali) and a strict mode
• German and Turkish interface
• Free, no ads, no account, no location tracking

This app is not a fatwa; it is a pre-check. For a binding decision, look for a halal certificate and ask a scholar.
Product data: Open Food Facts (ODbL).
```

### Uzun açıklama — de-DE
```
Halal Check prüft beim Scannen des Barcodes die Zutatenliste und E-Nummern (E120, E441, E471 …) und zeigt haram oder zweifelhafte Zutaten mit Begründung an.

• Barcode-Scanner für Millionen Produkte aus deutschen und europäischen Supermärkten (Daten: Open Food Facts)
• Halal-Check von E-Nummern und Zutaten: Gelatine, Karmin, Alkohol, Schweinebestandteile und mehr
• Produkt nicht gefunden? Zutatenliste mit der Kamera lesen – die Analyse funktioniert auch offline
• Einstellung der Rechtsschule (Hanafi, Schafii, Maliki, Hanbali) und strenger Modus
• Deutsch und Türkisch
• Kostenlos, keine Werbung, kein Konto, kein Standort

Diese App ist keine Fatwa, sondern eine Vorprüfung. Für eine verbindliche Entscheidung achten Sie auf Halal-Zertifikate und fragen Sie einen Gelehrten.
Produktdaten: Open Food Facts (ODbL).
```

### Uzun açıklama — tr-TR
```
Halal Check, marketteki ürünün barkodunu okuttuğunuzda içindekiler listesini ve E-kodlarını (E120, E441, E471 …) inceler; haram ya da şüpheli maddeleri gerekçesiyle gösterir. Ürün helal mi, tek bakışta görün.

• Almanya ve Avrupa marketlerindeki milyonlarca ürün için barkod tarama (veri: Open Food Facts)
• E-kod ve içerik analizi: jelatin, karmin, alkol, domuz kaynaklı katkılar ve daha fazlası
• Ürün kayıtlı değil mi? İçindekiler etiketini kamerayla okutun; analiz internetsiz de çalışır
• Mezhep ayarı (Hanefi, Şafii, Maliki, Hanbeli) ve sıkı mod
• Türkçe ve Almanca arayüz
• Ücretsiz, reklamsız, hesap yok, konum toplanmaz

Bu uygulama bir fetva değildir; ön eleme aracıdır. Kesin karar için helal sertifikasına bakın ve bir âlime danışın.
Ürün verisi: Open Food Facts (ODbL).
```

## 7. Yayın
1. Länder/Regionen: önce AB + TR + CH + GB (sonra tüm ülkeler).
2. Produktion → Neuen Release erstellen → AAB → Versionshinweise (en/de/tr) → Vorschau → Speichern.
3. **Veröffentlichungen – Übersicht** → **zur Überprüfung senden** ⚠️ (geri çekilemez).

## Değişiklik günlüğü
- 15.12.2026: §6'ya en/de/tr uzun açıklama metinleri eklendi.
- 15.12.2026: uygulama Play Console'da oluşturuldu, 9 form dolduruldu (IARC'ta alkol 'Ja' → USK 12).
- 15.12.2026: belge oluşturuldu. Uygulama adı "Helal Check" → **"Halal Check"**. CI'a imzalı AAB eklendi.
- 15.12.2026 (akşam): Datensicherheit kaydedildi (Console'da fazladan 'Andere App-Leistungsdaten' işaretli — belgedeki 4 türe ek), Kategorie + Kontakt girildi, en-US Store-Eintrag metni taslak.
- 15.12.2026 (gece): Store-Eintrag üç dilde dolduruldu, görseller yüklendi, 30 ülke seçildi, AAB 15 (0.1.0) yüklendi, 13 değişiklik incelemeye gönderildi.
- 25.12.2026: **16 (0.1.1) incelemeye gönderildi** (1 değişiklik, %100, 3 dilde not). "Şimdi güncelle" uyarısı eklendi: `apps/mobile/plugins/withAppUpdate.js`
  (Play In-App Updates; ancak bundan sonraki sürümde görünür, telefonda denenmedi). Yeni izin yok, cihaz kaybı 0, uyarı yok. Konsol app ID `4972500466326339523`.
  AAB 104 MB: Playwright `set_input_files` 50 MB sınırına takılır → CDP `DOM.setFileInputFiles` ile yerel yol verilir.
