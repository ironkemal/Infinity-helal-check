# Helal / haram kaynak karşılaştırması (kural sürümü 2026.12.13-4)

Durum: **reviewed:false** — hiçbir kural fıkhi incelemeden geçmedi. Bu belge bir otorite listesi değil, internet araştırmasının dürüst özetidir.

## Araştırmanın sınırları (önce okuyun)

- Bu oturumda `WebFetch` ağ izin listesi nedeniyle **hiçbir sayfayı açamadı** (islamqa.org, halalmui.org, muis.gov.sg, diyanet.gov.tr, muftiwp.gov.my vb. çözümlenmedi). Tüm bilgi **WebSearch sonuç özetlerinden** geliyor; fetva metinlerinin kendisi okunmadı.
- Birincil, resmi **E-kod listesi bulunamayan** kurumlar: Diyanet/DİYK (yalnız haber özetleri), Türkiye HAK (E-kod listesi yayımlamıyor; akreditasyon kurumu), GİMDES (liste bulunamadı), IFANCA (yalnız ikincil blog), Halal Control (Almanya; yalnız GTAI sunumu, E-kod yok), ECFR (istihale/jelatin kararı bulunamadı; yerine IIFA/Fıkıh Akademisi bulundu), HFA (UK; rennet vb. kararı bulunamadı), JAKIM (resmi E-kod kararı bulunamadı; yerine Malezya Federal Bölge Müftülüğü fetvası bulundu).
- Kurallardaki eski `"GİMDES E-kod listesi (kontrol edilecek)"` kaynak ifadesi **doğrulanmış bir atıf değildir**; olduğu gibi bırakıldı, üzerine gerçek URL'ler eklendi.
- Değerlendirilen kaynak sayısı: ~30 URL (arama sonuçlarında özeti görülenler); bunlardan fetva/standart kategorisinde ~16, ikincil (blog/uygulama/Wikipedia) ~14.

## Karar kuralı

haram yalnız **ittifak** varsa; kaynak veya mezhep ayrışıyorsa ya da köken hayvansal/bitkisel olabiliyorsa şüpheli (`supheli`); büyük olasılıkla zararsız ama garantisiz ise `bilgi` + `strict_status: supheli` (uygulamada sıkı mod varsayılan olduğundan fiilen şüpheli, sahibi gevşetebilir). Mezhep farkı `madhab` alanıyla modellenir; **sıkı modda `strict_status` mezhep ayarını geçersiz kılar**, bu yüzden mezhebe göre değişen kurallarda `strict_status` kullanılmadı.

## Karşılaştırma tablosu

Kısaltmalar: SMIIC = OIC/SMIIC 1 ve 24; HMC = Halal Monitoring Committee (UK); MUI = LPPOM/MUI Endonezya; MY = Malezya Federal Bölge Müftülüğü (JAKIM değil); Deoband = Hanefi Darul Ifta Deoband; "kb" = kaynak bulunamadı.

| Madde | Bulunan görüşler (kaynak) | Uygulama durumu |
|---|---|---|
| Domuz ve türevleri, kan | Tüm kaynaklar ve mezhepler ittifak; SMIIC/HMC alkol, kan ürünlerini dışlar | **haram** |
| Alkollü içkiler (şarap, bira, viski…) | İttifak (hamr). MUI alkolsüz şaraba da helal vermez ([MUI](https://halalmui.org/wine-no-alcohol-halalkah/)) | **haram** (alkolsüz bira/şarap de haram bırakıldı) |
| Etanol / aroma taşıyıcısı / vanilya özü | SMIIC 1 alkolü tamamen yasaklar, SMIIC 24 türlere ayırır ([Pakistan uyarlaması özeti](https://pfa.gop.pk/wp-content/uploads/2023/02/SMIIC%2024%20Conv.pdf)); MUI 10/2018: yalnız hamr kaynaklı etanol yasak ([MUI](https://halalmui.org/en/understand-fatwa-mui-about-ethanol-levels-in-food-and-beverage-products/)); MY: aroma/boyada alkol, nihai üründe ≤%0,5 ise caiz, %20 alkollü boya yasak ([MY](https://muftiwp.gov.my/artikel/irsyad-fatwa/irsyad-fatwa-umum/3097-irsyad-al-fatwa-siri-ke-290-hukum-pewarna-makanan-20-peratus-alkohol)); MUIS: aroma ≤%0,5, nihai ≤%0,1 (arama özeti); HMC: her türlü alkolü dışlar; Hanefi: üzüm/hurma dışı alkolle çıkarılan vanilya caiz ([SeekersGuidance](https://seekersguidance.org/answers/hanafi-fiqh/is-vanilla-extract-permissible-if-it-was-extracted-with-non-wine-alcohol/)), temkinli alimler kaçınır; Mısır Dar al-Ifta: istihlak ([link](https://dar-alifta.org/en/fatwa/details/6245/food-mixed-with-alcohol-is-it-permissible)) | E1510, vanilya özü: **şüpheli**; aroma: bilgi+strict şüpheli |
| Şarap sirkesi / balsamik | MUI: sirke şarap dahil fermantasyonla olur, kaynak kritik ([MUI](https://halalmui.org/en/apple-cider-vinegar-is-halal-if/)). Mezhep detayı (Hanefi: şaraptan sirke istihale ile helal; diğerlerinde kasıtlı dönüştürme ihtilaflı): **genel fıkıh bilgisi, bu oturumda doğrulanamadı** | **şüpheli**; `madhab.hanefi: bilgi` (önce `bilgi` idi: diğer mezhepler için sıkılaştırma) |
| Soya sosu / shoyu / tamari | MUI: doğal fermantasyon alkolü, amaç içmek olmadığı için caiz ([MUI](https://halalmui.org/en/potentially-contains-alcohol-is-shoyu-halal/)); SMIIC/HMC alkolü dışlar → ihtilaf | bilgi + strict şüpheli |
| Kefir / kombucha / kvas | MUI 10/2018: fermente üründe ≤%0,5 caiz ([MUI](https://halalmui.org/en/kombucha-halalkah-drink-tea-fermented-mushroom/)); süt kefiri <%0,3, kombucha sıklıkla >%0,5; bazı sertifikacılar %0,5 eşiğini kabul etmez ([SeekersGuidance](https://seekersguidance.org/answers/general-counsel/are-kefir-and-kombucha-licit/), [Darul Iftaa Chicago](https://islamqa.org/hanafi/darul-iftaa-chicago/271050/the-islamic-ruling-on-kombucha-and-its-alcohol-content/)); IFANCA/HMC detayı: yalnız ikincil | kefir **bilgi**; kombucha, kvas **şüpheli** |
| E120 karmin / koşnil | Çoğu liste haram (böcek; [Islamweb](https://www.islamweb.net/en/fatwa/90369/the-ingredient-carmine)); HFA/JAKIM haram diyen ikincil listeler; **MUI Fetva 33/2011 caiz** ([özet](https://halalmui.org/?p=27068)); Brunei (Şafii) necis; İran istihale ile; Maliki'de böcekte kolaylık; **ihtilaf var** ([IIUM](https://journals.iium.edu.my/inst/index.php/hs/article/view/124)) | **haram** korundu (`maliki: supheli`); ihtilaf nedeniyle haramlık ittifaklı değil, **çözülmemiş madde** (aşağıya bkz.) |
| E904 şellak | HMC böcek kaynaklıyı dışlar; bir ikincil liste JAKIM/HFA haram der; bazı Hanbeli alimler caiz görür (arama özeti) | **şüpheli** (önce `bilgi`+strict) |
| E441 jelatin | Domuz jelatini çoğunluğa göre haram (DİYK haber özeti: [haber7](https://www.haber7.com/dini-bilgiler/haber/3480599-haribo-helal-mi-jelibonda-domuz-var-mi-jelatin-yemek-caiz-mi)); azınlık istihale/istihlak ile caiz (İslam Fıkıh Akademisi tartışması: [IIFA](https://iifa-aifi.org/en/33099.html)); UK Muslim Law Council üyeleri istihale (Patheos özeti); HMC hayvansal jelatini dışlar | **şüpheli** (domuz belirtilirse haram; balık/helal/bitkisel belirtilirse kalkan) |
| E471, E472, E473-E477, E478, E481-E483, E470, E570, E572 | Kaynağa bağlı; Hanefi Deoband E473-E478, E631, E635, E640, E920 hariç kalanları helal sayar ([Deoband](https://islamqa.org/hanafi/darulifta-deoband/109248/are-food-items-with-ingredients-codes-e473-e478-e631-e635-e640-e920-halaal-or-haraam/)); diğer listeler E471/E472'yi mushbooh yapar ([MuftiSays](https://islamqa.org/hanafi/muftisays/9412/can-you-provide-a-list-of-halal-doubtful-and-haram-e-codes-for-food-ingredients/) — sayfa içeriği okunamadı, yalnız başlık/özet) | **şüpheli** (mevcut + E478, E483, E479b yeni) |
| E322 lesitin | Doğrulanmış kaynaklarda ihtilaf **bulunamadı**; Deoband listesi hariç tutmuyor; kaynak genelde soya/ayçiçeği | **bilgi**; hayvansal belirtilirse şüpheli, soya/ayçiçeği belirtilirse temiz. (İlk planda E-kodu+strict vardı; OFF etiketleri her çikolatayı şüpheli yapacağı ve parantez içi kod bağlam görmediği için kod çıkarıldı.) |
| E430-E436 polisorbat | Yağ asidi bitkisel/hayvansal olabilir; E-kod düzeyinde fetva **kb** (ikincil genel uyarı) | **şüpheli** |
| E422 gliserin | Domuz/helal olmayan hayvansaldan olabilir; bitkisel ise sorun yok (ikincil listeler) | **şüpheli** (mevcut) |
| E631, E635, E630-E634, E626-E629 | Deoband E631/E635'i hariç tutar; E631 balık/domuz/fermantasyon olabilir; üretici beyanı (tapyoka) tekil ([özet](https://islamqa.org/hanafi/darulifta-deoband/109248/are-food-items-with-ingredients-codes-e473-e478-e631-e635-e640-e920-halaal-or-haraam/)) | E631/E635/E630.. **şüpheli**; E627, E626.. **bilgi + strict şüpheli** (E627 strict eklendi) |
| E640 glisin | Deoband şüpheli listesinde | bilgi + strict şüpheli |
| E920 L-sistein (E921) | İhtilaf: IslamQA 248124 kaynak ne olursa olsun caiz (istihale) ([link](https://islamqa.info/en/answers/248124/ruling-on-eating-foods-that-contain-l-cysteine-e920)); başka cevap insan saçı/domuz kılını reddeder, kuş tüyüne izin verir ([link](https://islamqa.org/?p=127236)); Deoband şüpheli | **şüpheli**; sentetik/mikrobiyal belirtilirse kalkan |
| E542 kemik fosfatı, E1000 kolik asit | Hayvansal doku/safra; kesim belirsiz; E-kod fetvası **kb** | **şüpheli** |
| E153 bitkisel karbon, E161 ksantofiller, E1518 triasetin | Birincil kaynak **kb**; yalnız "kaynak/taşıyıcı hayvansal olabilir" uyarısı | bilgi + strict şüpheli (çıkarım, sahibi gevşetebilir) |
| E901 balmumu, E1105 lizozim | Bal/arı ürünü ve yumurta lizozimi genelde caiz; doğrulanmış fetva **kb** | **bilgi** |
| E913 lanolin, D3 vitamini | Canlı koyun yününden lanolin ve D3 helal ([lanolin](https://islamqa.org/hanafi/fatwaa-dot-com/157576/permissibility-impermissibity-of-lanolin/), [D3](https://islamqa.org/hanafi/daruliftaa-birmingham/136115/is-vitamin-d3-from-sheep-wool-halal/)); Malezya kozmetik incelemesi daha temkinli; kapsül jelatini ayrı konu | bilgi + strict şüpheli |
| E966 laktitol, E300, E330, E407, E415, E440 | Bu araştırmada ihtilaf bulunamadı | kural yok (temiz) |
| Peynir mayası / peynir / peynir altı suyu | Ebu Hanife: kesilmemiş hayvandan bile temiz; Şafii/Maliki/Hanbeli çoğunluk: necis ([IslamQA 2841](https://islamqa.info/en/answers/2841/is-animal-rennet-halal)); Hanefi içinde de ayrışma ([Darul Iftaa Chicago](https://islamqa.org/hanafi/darul-iftaa-chicago/271078/is-cheese-from-grocery-stores-halal-the-islamic-ruling-on-rennet/)); mikrobiyal/bitkisel sorunsuz; HMC/HFA rennet kararı **kb** | **şüpheli** (lab), süt ürünlerinde bilgi+strict; mikrobiyal kalkan |
| Karides | Şafii/Maliki/Hanbeli helal; Hanefi içinde ayrışma: SeekersGuidance (Arap örfünde balık) caiz, diğerleri mekruh ([link](https://seekersguidance.org/answers/hanafi-fiqh/how-does-the-hanafi-school-classify-shrimp-and-other-seafood/), [Al-Balagh](https://islamqa.org/hanafi/albalagh/22478/sea-food-in-the-four-madhahib/)); DİYK deniz ürünü açıklaması içeriği okunamadı | temiz, `hanefi: supheli` (mevcut) |
| Yengeç/ıstakoz, midye/istiridye/kalamar/ahtapot, deniz ürünleri karışık | Hanefi: yalnız balık; yumuşakça/kabuklu balık değil ([Wikipedia, ikincil](https://en.wikipedia.org/wiki/List_of_halal_and_kosher_fish)); diğer üç mezhep genelde helal | temiz, `hanefi: supheli` |
| Yılan balığı | Hanefi'de balık sayılır ama ikincil özet istisna bildirir; Maliki'de istisna bildirilir (arama özeti, doğrulanamadı) | temiz, `hanefi`/`maliki: supheli` |
| Böcek ürünleri | Hanefi/Şafii/Hanbeli çoğunlukla haram, Maliki'de kolaylık; çekirge dört mezhepte helal (genel bilgi, doğrulanamadı) | böcek **şüpheli**; çekirge **bilgi** |
| At eti, kurbağa | Mezhepler ayrışır (genel fıkıh bilgisi, bu oturumda kaynak doğrulanmadı) | **şüpheli** |
| Hayvansal yağ/talg, sakatat, sülze, hayvansal protein, mortadella/bratwurst/chorizo | Tür ve kesim belirsiz; domuz olabilir | **şüpheli** (domuz belirtilirse haram; helal belirtilirse temiz) |
| Kemik kömürlü şeker, bal, propolis, maya özütü, omega-3 | Bone char: şekerde sorun olarak anılıyor (dergi özeti); etikette görünmediği için kural yazılamaz. Bal/propolis: ihtilaf bulunamadı. Maya özütü: genelde helal, etanolde üretilen torula maya uyarısı tekil | **kural yok** (yalnız bu not) |

## Yapılan durum değişiklikleri (yön)

| Kural | Önce | Sonra | Gerekçe |
|---|---|---|---|
| e904-schellack | bilgi (strict: şüpheli) | **şüpheli** | otoriteler ayrışıyor; sıkılaştırma. İki fixture güncellendi |
| e627-guanylat | bilgi | bilgi + strict şüpheli | köken belirsiz; sıkılaştırma |
| essig-wein | bilgi | şüpheli, `hanefi: bilgi` | mezhepler ayrışıyor; Hanefi için değişmedi |
| istisna-emulgator-angabe | "emulgator: polysorbat/sorbitan" kalkanları | kalkanlar kaldırıldı | E430-436 ve E491-495 kurallarını yutuyordu (sıkılaştırma) |
| *Zayıflatma yok* | | | Hiçbir haram/şüpheli daha zayıf bir duruma indirilmedi. Yanlış pozitif kalkanları (Indigokarmin E132, Cochenillerot A E124, Muschelnudeln, Austernpilz, Lebertran) yalnızca açıkça haram/şüpheli olmayan maddeleri korur. |

## Çözülmemiş maddeler

- **E120 karmin**: haram mı şüpheli mi? MUI, İran, Maliki caiz; Brunei, çoğu liste haram. Mevcut `haram` korundu (araştırma "ittifak helal" kanıtlamadı), ancak "ittifak haram" da kanıtlanamadı; sahibi karar vermeli (öneri: Hanbeli/Şafii/Hanefi için de `supheli`).
- Alkolsüz bira/şarap: MUI helal vermez; diğer sertifikacılar %0,5 altını kabul edebilir; haram bırakıldı, ihtilaf açık.
- Resmi birincil kaynaklar (Diyanet HelalGida.pdf, SMIIC metni, HAK, JAKIM listesi, IFANCA, HFA, Halal Control, GİMDES) ağ kısıtı nedeniyle okunamadı; ağ izni verilirse yeniden doğrulanmalı.
- Sonuçların hiçbiri fıkhi bir otoritenin incelemesinden geçmedi (`reviewed:false`).
