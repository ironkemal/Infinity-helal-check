# İş taslağı (parçalar ve adımlar)

`is-taslagi` skill'iyle [MIMARI.md](MIMARI.md) belgesinden çıkarıldı. **Henüz GitHub
issue'su açılmadı.** Durum (2026-12-13): ✅ bitti · 🟡 kısmen · boş = başlanmadı. Onaylanan maddeler için parça ana issue, adım alt issue olarak
açılacak. InfinityMade Hub'daki proje yapısına (`proje_yapisi` / `im yapi`) bu ortamdan
erişilemedi, bu yüzden tüm parçalar yeni öneri olarak yazıldı ve sahipleri boş
bırakıldı. Sahibi lider seçecek.

| Parça | Yeni adım | Sahip | Not |
|---|---|---|---|
| **P1 Altyapı** | Monorepo iskeleti (pnpm workspaces, TS, ESLint, Vitest) | ? | ✅ — Faz 0 |
| P1 Altyapı | GitHub Actions: test + tip kontrolü + kural şeması doğrulama | ? | ✅ — Faz 0 |
| **P2 Kural motoru** | `packages/engine`: normalize + E-kod çıkarma + madde eşleştirme | ? | ✅ — Faz 0 |
| P2 Kural motoru | Yakınlık kuralları (jelatin (sığır) vb.) + olumsuzlama/yanlış pozitif listesi | ? | ✅ — Faz 0 |
| P2 Kural motoru | Mezhep tablosu ve karar birleştirme (en kötü durum kazanır) | ? | ✅ — Faz 0 |
| **P3 Kural verisi** | `rules/` JSON şeması + ilk E-kod listesi (~150 kayıt, kaynaklı) | ? | 🟡 24 E-kod (hedef ~150), fıkhi kontrol bekliyor — Fıkhi kontrol gerekir |
| P3 Kural verisi | İçerik maddeleri listesi (~60 kayıt; önce Almanca, sonra TR/EN/FR/NL) | ? | 🟡 32 kural (11'i istisna kalkanı) — Bileşik kelimeler |
| P3 Kural verisi | Et/kesim kuralları ("kesim belirsiz") + görüş ayarı | ? | ✅ (fıkhi kontrol bekliyor) — Fıkhi kontrol gerekir |
| P3 Kural verisi | `certifiers.json`: Almanya/AB helal sertifika kuruluşları listesi | ? | Elle derleme |
| P3 Kural verisi | 30 gerçek ürün metni + beklenen sonuç (golden test): yarısı Alman marketi (Rewe, Edeka, Aldi, Lidl), yarısı Türk marketi | ? | 🟡 94 SENTETİK örnek var; gerçek ürünler eklenecek — Fotoğraf + metin |
| **P4 API** | Hono + Cloudflare Worker iskeleti, `packages/contracts` (Zod), sağlık kontrolü | ? | ✅ — Faz 1 |
| P4 API | D1 şeması + migration'lar (Drizzle) | ? | ✅ — ADR-0003 tablo ayrımı |
| P4 API | OFF istemcisi + 7 gün önbellek + `GET /v1/products/:barcode` | ? | ✅ — User-Agent, limit |
| P4 API | Cihaz anahtarı (`POST /v1/devices`) + hız sınırı | ? | ✅ — ADR-0004 |
| P4 API | `POST /v1/analyze`, `/v1/contributions`, `/v1/reports` | ? | ✅ — Faz 3 |
| **P5 Yayın/Ops** | Cloudflare hesabı, `wrangler` ile staging/üretim yayını (GitHub Actions) | ? | ADR-0005 |
| P5 Yayın/Ops | D1 haftalık dışa aktarma + Workers günlük/limit izleme | ? | Ücretsiz plan sınırları |
| P5 Yayın/Ops | D1'i Batı Avrupa bölgesinde açma + Cloudflare DPA kabulü | ? | ADR-0006 |
| **P6 Mobil** | Expo projesi (development build), API istemcisi, TR/DE çeviri altyapısı | ? | ✅ — Faz 2 |
| P6 Mobil | Barkod okuma ekranı + sonuç ekranı (4 durum, gerekçeler, atıf) | ? | ✅ (cihazda denenmedi) |
| P6 Mobil | Geçmiş (SQLite) + mezhep ayarı + çevrimdışı son sonuç | ? | ✅ |
| P6 Mobil | ML Kit OCR ile etiket okuma + katkı gönderme akışı | ? | ✅ (cihazda denenmedi) — Faz 3 |
| **P7 Yönetim paneli** | Giriş + katkı onay/ret + yanlış sonuç bildirimleri listesi | ? | 🟡 API uçları hazır (Access JWT); web arayüzü yok — Faz 3 |
| **P8 Play Store** | Paket adı, ikon, TR/DE mağaza metni | ? | Faz 4 |
| P8 Play Store | Datenschutzerklärung (TR/DE) + Impressum sayfası (Pages) | ? | Hukukçu kontrolü |
| P8 Play Store | DSA tacir beyanı + AB ülkelerinde yayın ayarı | ? | |
| P8 Play Store | Veri güvenliği formu + dahili test → kapalı test → üretim | ? | Hesap türü kontrolü |

## Sorular
- Soru: Cloudflare hesabı InfinityMade adına mı açılacak? `*.workers.dev` adresi yeterli mi, yoksa kendi alan adı mı kullanılacak?
- Soru: Kural listesinin fıkhi kontrolünü kim yapacak? Hangi kurumun E-kod listesi esas alınacak?
- Soru: İlk sürümde iOS da gerekiyor mu, yoksa yalnız Android mi?
- ~~Arayüz dilleri~~ → Cevap (2026-12-13): Türkçe + Almanca yeterli.
- Soru: InfinityMade hangi ülkede kayıtlı (Impressum ve DSA bilgileri buna göre)?
- Soru: Sertifikasız et ürünlerinde varsayılan görüş ne olsun ("şüpheli" önerisi)? Kesim konusunda hangi kurumun görüşü esas alınacak?
- Soru: Yönetim paneline kimler girecek? Katkıları kim onaylayacak?
- ~~Play adı ve paket adı~~ → Cevap (2026-12-15): **Helal Scan**, `com.infinitymade.helalscan`; Play başlığı "Helal Scan: Halal E-Kod Check".
