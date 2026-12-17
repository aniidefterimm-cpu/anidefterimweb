# Meta Pixel kurulumu — 29 Kasım 2026

- İşletme portföyü: anii.defterimmm (1168730552244000).
- Veri seti / Pixel: Anı Defterim Web — 1831786084724845.
- Bağlı reklam hesabı: Sayfa — 1479761150761745.
- Alan adı aniidefterim.com, Meta Business Settings üzerinde Verified. Domain ID: 1793677318595458. Doğrulama etiketi ilk HTML head içindedir.
- Traffic permissions allow list: aniidefterim.com ve alt alanları. Site piksel kodu ayrıca yalnız aniidefterim.com hostunda çalışır; özel yönetim dağıtımında bulunmaz.
- Meta Pixel ve Google Analytics izinleri ayrı. Önceki Analytics izni Meta izni sayılmaz; Meta etiketi ayrı izin verilince yüklenir. İzin geri alınabilir.
- Manuel olaylar: PageView, ViewContent, AddToCart, InitiateCheckout, Purchase. Fiyatlar kuruştan TRY tutarına çevrilir; satın alma yalnız bu cihazda takip edilen ödeme akışının sunucuda doğrulanmış sonucundan, sipariş bazında tekilleştirilerek gönderilir.
- Olay verisine isim, e-posta, telefon, adres, mektup, kişiselleştirme metni veya yüklenen dosyalar eklenmez. Meta olağan bağlantı IP/tarayıcı/çerez ve sayfa bilgilerini alabilir; çerez politikasında açıklanır.
- Serbest metin veya bilinmeyen sorgu içeren URL ve referrer üzerinde Pixel yüklenmez. Ürün ID ve fbclid sorguları desteklenir.
- Meta tarafında Automatic events, Automatic website matching, Track events automatically without code ve Automatically include more detailed page and product info kapalı. Kodda autoConfig false.
- CAPI veya erişim tokenı kurulmadı. Ücretli reklam oluşturulmadı / yayınlanmadı.
- 58 test geçti. Canlı sitede izin öncesi Facebook scripti bulunmadığı, izin sonrası fbevents.js kitaplığının loaded durumuna geçtiği DOM üzerinden doğrulandı. Domain doğrulaması Meta UI'da Verified olarak görüldü.
- Test Events ekranında gelen PageView/ViewContent kaydı henüz gözlenmedi. Sunucuya olay kabulü doğrulanmış gibi raporlanmamalı. Site stokları sıfır ve Shopier henüz kapalı olduğundan gerçek ödeme testi yapılmadı; sahte Purchase gönderilmedi.
- Görseller: docs/meta-domain-verified.jpg, docs/meta-pixel-consent-live.jpg.

## Test Events kontrolü

- Meta standart tek piksel `track` çağrıları kullanılıyor; PageView için açık boş parametre nesnesi verilir.
- Script yalnız pazarlama izni sonrasında oluşturulduğundan soğuk başlangıçta doğrudan grant ile başlar; gereksiz revoke/grant başlangıç kuyruğu kaldırıldı. İzin geri alındığında revoke ve olay engelleme korunur.
- İlgili 6 izin/olay/ödeme tekilleştirme testi geçti.
- Canlı sürüm: cb116de8-726c-40a4-b3ed-77de0ba2035e.
- Tarayıcının dahili çerez sayfasını açma girişimi tarayıcı URL güvenlik politikası tarafından engellendi; başka yüzeyden dolaşılmadı ve çerez ayarları değiştirilmedi.
- Meta Test Events henüz alındı kaydı göstermedi. Kullanıcıdan normal Chrome sekmesinde, Meta ölçüm izni açıkken gerçek bir ürüne girmesi istendi. Otomatik ziyaret ile gerçek kullanıcı ziyaretini ayırarak yeniden kontrol edilecek.

## Doğrulandı

Meta Test Events üzerinde Anı Defterim Web / 1831786084724845 veri setinde `View content` ve `PageView` olayları **Processed**, kaynak **Browser**, kurulum **Manual setup** olarak görüldü. Alım doğrulandı; önceki bekleniyor notları bu iki olay için geçersizdir. Kanıt: docs/meta-test-events-verified.jpg. Sepete ekleme/checkout/Purchase gerçek canlı testi yapılmadı; stok ve ödeme durumu nedeniyle tamamlandığı iddia edilmemelidir.

Kullanıcının manuel testi için Meta Test Events ve 9 müşteri sayfası Chrome’da açık bırakıldı: ana sayfa, ürünler, ürün detayı, fotoğraf baskı, mektup atölyesi, sepet, giriş, hesap ve kayıt.

## Etkileşim ve dönüşüm kapsamı — 29 Kasım 2026

- Eklenen standart Meta olayları: CompleteRegistration, AddToWishlist, Search, Contact, CustomizeProduct, Lead (başarılı bülten kaydı).
- Özel Meta olayları: ButtonClick, LinkClick, ProductClick, Login, ViewCart, RemoveFromCart.
- GA4: ui_click, select_item, view_item_list, add_to_wishlist, remove_from_cart, view_cart, search, sign_up, login, contact, customize_product, generate_lead; mevcut view_item, add_to_cart, begin_checkout ve purchase korunur.
- Kayıt/giriş yalnız sunucu başarısından sonra yönlendirme üzerinde bir kez gönderilir. Google yeni hesap yanıtı created=true; mevcut hesap girişinde CompleteRegistration gönderilmez.
- Tıklamalar yalnız sabit eylem adı, sayfa bölgesi ve izinli hedef yolu içerir. Arama metni, iletişim adresi, kullanıcı metni ve dosya bilgisi gönderilmez. URL sorgu güvenlik kısıtları korunur.
- Sepet değişiklikleri yalnız başarılı API yanıtından sonra ölçülür. Kart/ödeme bilgileri Shopier üzerinde olduğundan AddPaymentInfo; aktif ücretli abonelik olmadığından Subscribe eklenmez.
- Yeni olayların kod ve test doğrulaması, Meta Test Events canlı kabul doğrulamasından ayrıdır. Yeni olayların tamamı henüz canlı kabul edildi diye raporlanmamalıdır.
- Kaynaklar: https://developers.facebook.com/documentation/meta-pixel/reference ve https://developers.google.com/analytics/devguides/collection/ga4/ecommerce

Dağıtım: 78711eba-5b65-4387-9ac9-1aa728910c4f. 62 test geçti; derleme sonrası yönetim izolasyonu/SEO kontrolleri geçti. Canlı dört ölçüm/istemci dosyası kaynakla birebir karşılaştırıldı, çerez politikası güncellemesi HTTP üzerinden doğrulandı. Yeni olayların Meta alım doğrulaması bu kontrolde yapılmadı.

## Mail Kulüp — 30 Kasım 2026

/mail-club canlı sitemap.xml içinde tek kayıt olarak doğrulandı. Pazarlama izninden sonra PageView ve sayfaya özel ViewContent (content_name: Mail Kulüp) gönderilir; aynı sayfada izin tekrar verildiğinde görüntüleme yinelenmez. Ön kayıt CTA düğmeleri MailClubInterest, başarılı gerçek kayıt Lead olarak ölçülür. Ücretli abonelik olmadığı için Subscribe veya Purchase gönderilmez.

Yalnız Mail Kulüp sayfasının 5 sabit bölüm bağlantısı URL güvenlik listesine eklendi; serbest hash ve e-posta/özel sorgu URL’lerinde etiket yüklenmez. Sayfa içi bağlantıdan sonra ön kayıt Lead engellenmez. 14 ilgili test geçti; canlı JS dosyaları kaynakla karşılaştırıldı. Bu kontrol Meta Test Events sunucu kabul doğrulaması değildir.
