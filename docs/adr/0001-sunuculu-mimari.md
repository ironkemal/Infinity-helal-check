# Kararı ve ortak ürün verisini merkezi bir API sunucusu tutar

Uygulama yalnız kişisel kullanım için değil, InfinityMade'in Google Play hesabından
yayımlanıp birçok telefonda kullanılacak. Bu yüzden kural motoru ve ürün verisi
cihazda değil, merkezi bir API sunucusunda tutuluyor. Böylece kural listesi
güncellenince uygulamayı yeniden yayımlamak gerekmez, bir kullanıcının tamamladığı
ürün herkese gelir ve Open Food Facts sorguları tek yerden önbelleğe alınır.
Kamera, barkod ve OCR cihazda kalır, sunucuya yalnız metin gider. Karar sahibi:
proje sahibi (InfinityMade), 2026-12-13.

## Considered Options
- Yalnız cihazda (sunucusuz): ilk taslakta önerildi. Kural güncellemesi için uygulama
  sürümü gerekir, kullanıcılar arasında veri paylaşımı ve katkı denetimi olmaz.
- Sunucusuz fonksiyonlar (Cloudflare Worker + KV): ucuz ama katkı ve bildirim gibi
  ilişkisel veriler ile yönetim paneli için uygun değil.

## Consequences
- Bir sunucu, veritabanı, yedekleme ve izleme işletmek gerekir (küçük de olsa sürekli maliyet).
- Sunucu çökerse uygulama yalnız önbellekteki eski sonuçları gösterebilir. Motorun
  cihazdaki kopyası çevrimdışı yedek olarak kalır.
- Sunucu hız sınırı ve kötüye kullanım önlemleri gerektirir (bkz. ADR-0004).
