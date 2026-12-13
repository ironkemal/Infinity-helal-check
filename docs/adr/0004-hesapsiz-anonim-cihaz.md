# Kullanıcı hesabı yok; anonim cihaz anahtarı ve hız sınırı kullanılır

Uygulamanın amacı reklamsız ve sürtünmesiz olmak. Bu yüzden kullanıcı hesabı
açılmıyor. İlk açılışta sunucu rastgele bir cihaz anahtarı verir. Sunucu yalnız bu
anahtarın özetini (hash) saklar ve onu hız sınırı ile kötüye kullanan cihazları
engellemek için kullanır. Tarama geçmişi cihazda kalır. Sunucu kişisel veri
toplamaz; loglarda IP adresi saklanmaz ya da kısaltılarak saklanır. Yönetim paneli
ise girişle korunur. Karar sahibi: proje sahibi (InfinityMade), 2026-12-13.

## Considered Options
- E-posta ya da Google ile giriş: katkıların sahiplenilmesi kolaylaşır ama KVKK yükü
  ve kullanım sürtünmesi artar.
- Tamamen açık API: kötüye kullanım ve OFF limitinin tüketilmesi riski var.

## Consequences
- Cihaz anahtarı taklit edilebilir. Gerekirse Play Integrity API eklenir.
- Uygulama yeniden kurulunca geçmiş ve anahtar kaybolur (kabul edilen kısıt).
- Play veri güvenliği formu: "kişisel veri toplanmıyor" beyanı bu karara dayanıyor.
