# İş taslağı (parçalar ve adımlar)

`is-taslagi` skill'iyle [MIMARI.md](MIMARI.md) belgesinden çıkarıldı. **Henüz GitHub
issue'su açılmadı.** Onaylanan maddeler için parça ana issue, adım alt issue olarak
açılacak. InfinityMade Hub'daki proje yapısına (`proje_yapisi` / `im yapi`) bu ortamdan
erişilemedi, bu yüzden tüm parçalar yeni öneri olarak yazıldı ve sahipleri boş
bırakıldı. Sahibi lider seçecek.

| Parça | Yeni adım | Sahip | Not |
|---|---|---|---|
| **P1 Altyapı** | Monorepo iskeleti (pnpm workspaces, TS, ESLint, Vitest) | ? | Faz 0 |
| P1 Altyapı | GitHub Actions: test + tip kontrolü + kural şeması doğrulama | ? | Faz 0 |
| **P2 Kural motoru** | `packages/engine`: normalize + E-kod çıkarma + madde eşleştirme | ? | Faz 0 |
| P2 Kural motoru | Yakınlık kuralları (jelatin (sığır) vb.) + olumsuzlama/yanlış pozitif listesi | ? | Faz 0 |
| P2 Kural motoru | Mezhep tablosu ve karar birleştirme (en kötü durum kazanır) | ? | Faz 0 |
| **P3 Kural verisi** | `rules/` JSON şeması + ilk E-kod listesi (~150 kayıt, kaynaklı) | ? | Fıkhi kontrol gerekir |
| P3 Kural verisi | İçerik maddeleri listesi (~60 kayıt, TR/EN/DE/FR eş anlamlılar) | ? | |
| P3 Kural verisi | Marketten 30 gerçek ürün metni + beklenen sonuç (golden test) | ? | Fotoğraf + metin |
| **P4 API** | Hono + Cloudflare Worker iskeleti, `packages/contracts` (Zod), sağlık kontrolü | ? | Faz 1 |
| P4 API | D1 şeması + migration'lar (Drizzle) | ? | ADR-0003 tablo ayrımı |
| P4 API | OFF istemcisi + 7 gün önbellek + `GET /v1/products/:barcode` | ? | User-Agent, limit |
| P4 API | Cihaz anahtarı (`POST /v1/devices`) + hız sınırı | ? | ADR-0004 |
| P4 API | `POST /v1/analyze`, `/v1/contributions`, `/v1/reports` | ? | Faz 3 |
| **P5 Yayın/Ops** | Cloudflare hesabı, `wrangler` ile staging/üretim yayını (GitHub Actions) | ? | ADR-0005 |
| P5 Yayın/Ops | D1 haftalık dışa aktarma + Workers günlük/limit izleme | ? | Ücretsiz plan sınırları |
| **P6 Mobil** | Expo projesi (development build), API istemcisi | ? | Faz 2 |
| P6 Mobil | Barkod okuma ekranı + sonuç ekranı (4 durum, gerekçeler, atıf) | ? | |
| P6 Mobil | Geçmiş (SQLite) + mezhep ayarı + çevrimdışı son sonuç | ? | |
| P6 Mobil | ML Kit OCR ile etiket okuma + katkı gönderme akışı | ? | Faz 3 |
| **P7 Yönetim paneli** | Giriş + katkı onay/ret + yanlış sonuç bildirimleri listesi | ? | Faz 3 |
| **P8 Play Store** | Paket adı, ikon, mağaza metni, gizlilik politikası sayfası | ? | Faz 4 |
| P8 Play Store | Veri güvenliği formu + dahili test → kapalı test → üretim | ? | Hesap türü kontrolü |

## Sorular
- Soru: Cloudflare hesabı InfinityMade adına mı açılacak? `*.workers.dev` adresi yeterli mi, yoksa kendi alan adı mı kullanılacak?
- Soru: Kural listesinin fıkhi kontrolünü kim yapacak? Hangi kurumun E-kod listesi esas alınacak?
- Soru: İlk sürümde iOS da gerekiyor mu, yoksa yalnız Android mi?
- Soru: Yönetim paneline kimler girecek? Katkıları kim onaylayacak?
- Soru: Uygulamanın Play'deki adı ve paket adı (`com.infinitymade.helalcheck` önerisi) uygun mu?
