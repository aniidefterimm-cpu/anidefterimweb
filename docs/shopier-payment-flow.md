# Shopier sipariş ve ödeme akışı

8 Aralık 2026. Kod müşteri ve Access korumalı yönetim Worker'larına yayımlandı. Kullanıcının eksik ürün okuma yetkisine rağmen açma talimatıyla **müşteri ödeme düğmesi etkinleştirildi** (`SHOPIER_ENABLED=1`). Sağlık ucu `paymentConfigured:true`; canlı sepette düğmenin etkinliği doğrulandı. Kullanıcının Cloudflare'a eklediği token korundu; anahtar yönetim ekranı eklenmedi.

## Hesap yetkisi ve açılış koşulları

Hesap kontrolünde ürün listeleme ve tek ürün okuma 403; sipariş, iade ve webhook okuma 200 döndü. Önceki denemede ürün oluşturma başarılıydı. Eksik `products:read` yetkisi nedeniyle belirsiz oluşturma sonuçlarının uzlaştırılması ve güvenli ürün kapatma aksayabilir. Kullanıcı bu sınırlama bildirilmesine rağmen ödemeyi açmayı açıkça istedi. Ödeme tutarı, referansı, ürün kimliği, para birimi ve imza doğrulamaları kaldırılmadı.

Tam işleyiş için gereken kapsamlar: `products:read`, `products:write`, `orders:read`; iade yönetimi için `refunds:read` ve `refunds:write`. İade yazma yetkisi gerçek iade gönderilerek test edilmedi. Token değişirse yalnız Cloudflare secret olarak kaydedilmeli; kaynak dosyaya veya sohbete yazılmamalıdır. Kontrollü gerçek siparişle Shopier kaynaklı webhook, tutar/ürün eşleşmesi ve yönetim üretim görünümünün uçtan uca testi hâlâ tamamlanmalıdır.

## Uygulanan akış

1. Kimliği doğrulanmış müşteri JPG/PNG/WebP dosyasını en fazla 10 MB olarak yükler. Orijinal baytlar özel R2'ye yazılır; boyut ve SHA-256 D1'e kaydedilir. Kırpma, ayrı önizleme ve normalize koordinat tarifi olarak tutulur; orijinalin üzerine yazılmaz. Dosya okuma sahiplik veya yönetici yetkisi gerektirir. R2 public erişimi ve özel alan adı kapalıdır.
2. Backend güncel ürün/atölye tarifesi, adet, seçenekler, kupon ve kargoyu hesaplar; müşteri toplamıyla fark varsa yeniden kontrol ister. Fotoğraf sahipliği ve seçilen adet doğrulanır.
3. D1 atomik işleminde benzersiz `AD-...` referansı, sipariş kalemleri, sepet anlık görüntüsü, stok rezervasyonu ve sürümlü sözleşme onayları oluşturulur. Ödeme durumu `orders.payment_state` ve `shopier_payments.state` alanlarında `pending_payment` olur. Mevcut üretim akışıyla uyum için `orders.status` başlangıçta `pending` kalır.
4. Sipariş bedelini temsil eden fiziksel, özel listeli Shopier ürünü oluşturulur. Açıklama gerçek ürün/seçenekleri ve sipariş referansını taşır; özel fotoğraf, mektup içeriği ve adres sağlayıcı ürününe aktarılmaz. Shopier ürün kimliği ve doğrulanmış HTTPS ödeme adresi D1'e bağlanır. Ağ hatası gibi belirsiz oluşturma sonucu ikinci POST ile tekrarlanmaz; API'de referansla uzlaştırılır.
5. `order.created`, `refund.requested`, `refund.updated` abonelikleri kuruldu. İmza anahtarları D1'de mevcut master secret ile AES-GCM şifreli tutulur. Ham gövde üzerinden HMAC-SHA256 imzası kontrol edilir; bildirim dayanıklı kuyruğa alınır. Webhook tek başına ödeme kanıtı değildir: Shopier sipariş API'si yeniden okunur.
6. Ödendi durumu, sipariş referansı, fiziksel ürün kimliği/türü, tek kalem/adet, satır fiyatı, toplam, sıfır sağlayıcı kargosu ve TRY para birimi eşleşmeden sipariş ödenmiş sayılmaz. Tekrarlanan bildirimler ve eşzamanlı işler koşullu güncellemelerle ikinci sipariş veya stok düşümü oluşturmaz.
7. Doğrulanmış ödeme yönetimde üretime uygun görünür. Bu, mevcut Access korumalı kendi yönetim panelidir; yeni bir localhost yönetim sunucusu kurulmadı. Orijinal dosya, SHA-256 ve kırpma bilgileri yönetimde okunabilir. Sonradan değişen sepet satırları korunur; yalnız ödenen anlık görüntüyle aynı kalan satırlar temizlenir.
8. Müşteri iptali ve 24 saatlik süre sonu rezervasyonu yalnız bir kez bırakır. Süre sonunda gelen ödeme üretime otomatik açılmaz; incelemeye ayrılır. API kesintileri yeniden denenir. Shopier mevcut sipariş API'si yalnız ödenmiş siparişleri sunduğundan, her başarısız kart denemesine ayrı kesin sağlayıcı durumu atfedilmez; açık yerel hatalar, iptal, süre sonu ve belirsiz durumlar ayrı yönetilir.
9. Yönetim iadeyi kuyruğa alır; tutar bütçesi ve tekrarlama koruması uygulanır. İade API'sinden doğrulanan sonuçla kısmi/tam iade durumu güncellenir. Belirsiz gönderim otomatik tekrarlanmaz. Fiziksel ürün iadesinde stok otomatik artırılmaz.
10. Kullanılmayan veya tamamlanan dinamik ürünlerde sahiplik, referans, fiyat ve tür doğrulanır; stok sıfırlanarak satış kapatılır. Finansal geçmişi korumak için sağlayıcı ürünü kalıcı silinmez. API erişim hatasında kapatma ertelenir ve yeniden denenir.

## Doğrulamalar

- İzole otomatik testler: **122 başarılı**. Fiyatlandırma, imza sahteciliği, tekrar bildirim, eşleşmeme, rezervasyon, süre sonu/geç ödeme, API kesintisi, iade bütçesi ve orijinal dosya senaryoları dahil.
- Canlı teknik webhook testi: kurulu abonelik anahtarıyla imzalanmış eşleşmeyen teknik bildirim 200; sahte imza 401. Sipariş ve kuyruk değişmedi. Bu test gerçek Shopier ödeme bildirimi değildir.
- Canlı tarayıcı yüklemesi: mevcut herkese açık marka görseli test fotoğrafı olarak yüklendi ve kırpıldı. R2 üzerinde SHA-256 ve bayt uzunluğu giriş dosyasıyla birebir eşleşti; kırpılmış önizleme orijinale bağlı kaldı. Sipariş veya tahsilat oluşturulmadı. İki test görseli özel depoda kaldı.
- R2 public r2.dev erişimi kapalı; özel alan adı yok. Ortak header/footer 32 sayfada ve SEO doğrulamasında başarılı.
- İlk kurulumda kapalı düğme doğrulandı; sonraki açık kullanıcı talimatıyla ödeme etkinleştirildi ve canlı sepette etkin düğme doğrulandı. Açılışta ilgili 8 akış testi tekrar geçti. **Gerçek tahsilat/iade ve sağlayıcıdan gerçek ödeme webhook'u henüz test edilmedi.**

Teknik test sonuçları `.codex-audits/shopier-implementation/live-photo-test.json`, `live-webhook-test.json` ve `webhook-setup-result.json` dosyalarında; bu dosyalar secret içermez.

## Yayın ve veri değişikliği

`migrations/0015_shopier_flow.sql` uygulandı. Öncesinde kaynak ve D1 yedeği `.codex-backups/shopier-flow/` altında alındı; veritabanı yedeği kişisel veri içerebilir, paylaşılmamalıdır. Eski yükleyiciyle şema geçişi arasındaki uyum, önce açık kolon isimleri kullanan geçici sürüm yayımlanarak korundu. Geçici kaynak ana projeden kaldırıldı.

- Müşteri Worker sürümü (ödeme açık): `db0a400c-7115-4173-9730-e29b47a19472`.
- Yönetim Worker sürümü: `371e390b-92a1-4dfb-8a9c-640ba28ee283`.
- Şema geçişi geri dönüş noktası: `00000a4b-00000006-0000513b-980ddf9228d17506409c69ef93e3b3e3`.

Canlı migration takip tablosunda eski eksik kayıtlar bulunduğundan toplu migration apply kullanılmamalı; yalnız incelenmiş yeni migration uygulanmalıdır. Mevcut stoklar bu kurulumda değiştirilmedi.

## Resmî kaynaklar

- [Shopier API dokümantasyonu](https://developer.shopier.com/), [doküman dizini](https://developer.shopier.com/llms.txt).
- [Ürün oluşturma](https://developer.shopier.com/reference/post-products), [ürün modeli](https://developer.shopier.com/reference/the-product-model).
- [Yetki kapsamları](https://developer.shopier.com/docs/permission-scopes), [webhook sistemi](https://developer.shopier.com/docs/webhooks).
- [Sipariş modeli](https://developer.shopier.com/reference/the-order-model), [iade oluşturma](https://developer.shopier.com/reference/post-refunds).

API'nin fiziksel özel ürün oluşturabilmesi, hesabın kullanım koşullarına ilişkin bağımsız bir onay anlamına gelmez. Hesap kısıtları ve gerçek sağlayıcı bildiriminin uyumluluğu açılış testinde ayrıca doğrulanmalıdır.
