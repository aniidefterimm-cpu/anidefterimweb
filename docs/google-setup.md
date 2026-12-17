# Google kurulumu — 29 Kasım 2026

- Search Console: sc-domain:aniidefterim.com DNS TXT ile doğrulandı. Sitemap başarıyla işlendi; 29 adres keşfedildi.
- Sitemap: https://aniidefterim.com/sitemap.xml. Canlı ürünlerden ve herkese açık sayfalardan oluşturulur. Hesap, sepet, giriş ve özel yönetim hariçtir.
- GA4: Anı Defterim hesabı 417652792, mülk 566168324, Web akışı 16438832877, ölçüm G-Y1WM712QZK.
- Analytics: izin verilmeden Google etiketi yüklenmez. Otomatik geliştirilmiş ölçüm, Google Signals, reklam kişiselleştirme ve Ads içinden GA yönetim erişimi kapalıdır. URL sorguları, mektup metni, kişiselleştirme ve yüklenen dosyalar gönderilmez.
- Satın alma yalnız bu cihazda başlatılmış ve sunucuda ödemesi doğrulanmış siparişlerden, işlem kimliğiyle tekilleştirilerek ölçülür. Mevcut eski siparişler topluca dönüşüm sayılmaz.
- Google Ads: Anı Defterim 323-868-5093. GA4 bağlantısı kuruldu. Arama kampanyası Türkiye varlık hedeflemesi, sıralı eşleme anahtar kelimeleri; arama ortakları ve Display kapalı. Kart/ödeme profili kullanıcıya bırakıldı. Yayın başlamadı.
- Bütçe: kullanıcı haftalık 1000 TL üst sınır verdi. İlk kurulum yalnız günlük ortalama sunuyor. Yayın öncesinde tarihli 7 gün toplam 1000 TL bütçe ayarlanmalı. Geçici günlük 71,42 TL, günlük 2 kat harcama olasılığında 7 günde 999,88 TL reklam harcaması sınırında kalır. Vergi/faturalama ayrıca kontrol edilmeli. Kart ekleme ekranında son Gönder işlemi kampanyayı etkinleştirebilir; yayın öncesi gözden geçirme gereklidir.
- Merchant Center: Anı Defterim 5920781918. Türkiye/Türkçe. https://aniidefterim.com/merchant-feed.xml günlük güncelleme için bağlandı; 8 gerçek ürün incelemede. Feed fiyat ve stoku D1 veritabanından alır; fotoğraf paketi 34 adet 10×15 cm olarak hesaplanır.
- Kayıtlı iş adresi kullanıcıdan alındı ve Merchant Center adres adımı tamamlandı. Hassas kayıtlı adres bu dosyada tekrarlanmıyor.
- Kullanıcı kargoya teslim süresini 1–3 gün olarak açıkladı. Taşıyıcının yolculuk süresi ve iade ücret/işlem koşulları bilinmediğinden Merchant kargo ve iade politikaları henüz tamamlanmadı.
- Canlı stoklar sıfır; Shopier PAT başvurusu bekleniyor ve ödeme henüz etkin değil. Reklam yayını/alışveriş onayı için bu ticari engeller giderilmeli.

## Teknik SEO

31 sayfada açıklamalar, canonical, Open Graph/Twitter, JSON-LD, robots yönergeleri; ürünlerde ilk HTML içinde canlı fiyat/stok/içerik. Anı defteri, mektup gönder ve fiziksel Mail Club bilgilendirme sayfaları. Mail Club otomatik abonelik satışının şu anda bulunmadığı açıkça belirtilir. Sahte değerlendirme, fiyat, stok veya abonelik planı eklenmedi.

## Son durum

- Son canlı sürüm: 5f185eae-5662-4172-b3f8-5b107361b5c0.
- 54 test geçti. scripts/verify-seo.mjs canlı 27 herkese açık URL metadatasını, özel sayfa noindex kurallarını, gerçek 404 ve Merchant fiyat/stok verilerini doğruladı. 31 canlı sayfada ortak header/footer geçti.
- GA4 purchase, Ads hesabına `aniidefterim.com (web) purchase` dönüşümü olarak eklendi. Şimdilik Secondary; teklif optimizasyonunda Primary yapmak için Ads hesabından düzenlenmeli. Ads bu hesabın kurulumu tamamlanana kadar dönüşüm ayrıntı bağlantısını kampanya kurulumuna yönlendirdi; Primary değişikliği yapılmadı.
- Merchant kayıtlı iş adresi tamamlandı (4/6). İade politikası taslağı son alanlarda, kaydedilmedi: gönderim yöntemi/etiket sorumluluğu ve geri ödeme süresi kullanıcıdan netleştirilmeli. Kişiselleştirilmiş ürün istisnaları politika kaydında ayrıca işlenmeli.
- Kullanıcıdan kargo taşıma süresi, standart iadenin kargo masrafı sorumlusu ve geri ödeme işlem süresi istendi; yanıt bekleniyor. Kargoya teslimin 1–3 gün olduğu teyitli.
- Google Ads ilk kurulumunda 0532 ile başlayan farklı bir telefon otomatik önerilmişti; yayın öncesi çağrı öğeleri kaldırılmalı veya kullanıcının verdiği 0540 994 58 16 ile doğrulanmalı. Bu nedenle kart ekranındaki son Gönder işlemiyle doğrudan reklam başlatılmamalı.
- Son tarayıcı oturumunda kontrol bağlantısı CDP focus yanıtı vermedi. Açık sekmeler envanterde görüldü; yeni finansal veya yayın işlemi yapılmadı. Kart ekleme kullanıcıda kalıyor. Bekleyen kart ekranı görseli: docs/google-ads-payment-handoff.jpg.
