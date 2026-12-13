# Hedef pazar Avrupa (önce Almanya): veri AB'de, GDPR, Almanca öncelikli kurallar

Uygulama ağırlıklı olarak Almanya'da ve Avrupa'da kullanılacak. Bu yüzden D1
veritabanı Batı Avrupa bölgesinde (`weur` konum ipucu) açılır ve veriler AB'de durur.
Gizlilik kuralları KVKK'ya değil GDPR'a (DSGVO) göre kurulur: IP saklanmaz, cihaz
anahtarının yalnız özeti tutulur, Cloudflare DPA kabul edilir, Türkçe ve Almanca
gizlilik politikası ve gerekiyorsa Impressum yayımlanır. Kural listesinde Almanca
birinci dildir. Avrupa'da sertifikasız etin kesim şekli bilinmediği için motor
"içerik" ve "kesim" kararını ayrı verir. Arayüz Türkçe ve Almanca olur. Karar
sahibi: proje sahibi (InfinityMade), 2026-12-13.

## Considered Options
- Türkiye odaklı kalmak (KVKK, Türkçe kurallar, HAK sertifikaları): kullanıcıların
  çoğu Avrupa'da olduğu için uygun değil.
- Veriyi bölge seçmeden bırakmak: Cloudflare en yakın bölgeyi seçer, ancak AB'de
  kalacağı garanti edilmez ve GDPR açısından anlatması zorlaşır.

## Consequences
- Avrupa'da merkezi bir helal otoritesi yok. Sertifika kuruluşları listesi elle
  derlenip bakımı yapılmalı.
- Almanca bileşik kelimeler motorun eşleştirmesini zorlaştırıyor. Golden testlerin
  yarısı Alman market ürünlerinden seçilir.
- Play Console'da AB DSA tacir beyanı gerekir, şirket iletişim bilgileri mağazada görünür.
- Sertifikasız et ürünleri varsayılan olarak "şüpheli (kesim belirsiz)" çıkar. Bu,
  kullanıcıya bir görüş dayatmamak için ayardan değiştirilebilir.
