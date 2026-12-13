# Ürün verisinin ana kaynağı Open Food Facts; bizim verimizden ayrı tutulur

Barkoddan içindekiler listesine ulaşmak için ücretsiz ve açık tek geniş kaynak
Open Food Facts (OFF). Verisi ODbL lisanslı: atıf vermek ve paylaşımı aynı lisansla
sürdürmek gerekiyor. Ham OFF verisi `off_cache` tablosunda, topluluk ve yönetici
verisi `products` tablosunda ayrı tutulur. Uygulamada "Veri: Open Food Facts (ODbL)"
atfı gösterilir. Onaylı topluluk katkıları OFF'a da gönderilir. OFF isteklerinde
7 günlük önbellek kullanılır (ürün okuma limiti dakikada 100). Karar sahibi: proje
sahibi (InfinityMade), 2026-12-13.

## Considered Options
- Ticari ürün veritabanı (GS1, perakende API'leri): ücretli, içindekiler metni çoğu zaman yok.
- Market sitelerinden veri kazıma: hukuki risk taşır ve kırılgan.
- Barkodla sorgulanabilen resmî helal sertifika veritabanı: araştırmada bulunamadı.

## Consequences
- Türk ürünlerinin kapsamı kısmi. OCR ve topluluk katkısı zorunlu hale geliyor.
- OFF verisiyle birleştirilmiş bir veritabanı dışarıya açılırsa ODbL kapsamında açık
  olarak paylaşılmalı. Kural listemiz (rules/) ayrı bir eser olarak kendi lisansıyla kalabilir.
- OFF'taki veri kullanıcı girdisidir ve hatalı olabilir. Sonuç ekranında kaynak gösterilir.
