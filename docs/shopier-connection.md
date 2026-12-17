# Shopier bağlantısı

Kullanıcının onayıyla mevcut PAT, açık Shopier anahtar ekranından Cloudflare mağaza Worker'ının Production ortamına `SHOPIER_TOKEN` adlı secret olarak kaydedildi. Kayıt Cloudflare arayüzünde `Secret / Value encrypted` olarak doğrulandı. Önizleme ortamına veya yönetim Worker'ına eklenmedi. Anahtarın değeri herhangi bir kaynak/ayar dosyasına yazılmadı.

Anahtarın bildirilen yetkilerinde `products:write` ve `orders:read` var; bildirilen son kullanma zamanı geçmemiş. Canlı `/api/health` yanıtında `ok: true` ve `paymentConfigured: true` görüldü.

Kullanıcı stok ekledikten sonra kart giriş ekranına kadar ilerleme kontrolü yapıldı. İlk ürün oluşturma isteğinde Shopier uzantısız ürün görseli URL'sini `400 media[0].url` hatasıyla reddetti. Toplu sipariş ödeme kaydının görseli mağazanın erişilebilir `/assets/brand-logo.jpg` JPEG logosu olarak düzeltildi; sitedeki ürün fotoğrafları değişmedi. Başarısız sağlayıcı yanıtları sunucu günlüğünde anahtar değeri maskelenerek kaydedilir. İlgili 19 backend testi geçti; canlı mağaza Worker sürümü `80a4dcb6-52c9-490b-923b-cd1f0d8e82cc`.

Canlı Shopier ürün oluşturma çağrısı başarılı oldu. `AD-CF37F0BFC463` uygulama siparişi için `53645801` sağlayıcı ürünü oluştu; toplam 409,90 TL. Shopier teslimat adımı tamamlandı ve kart sahibinin adı, kart numarası, son kullanma tarihi ve CVV alanlarının bulunduğu ödeme ekranına ulaşıldı. Kart alanları boş bırakıldı, Siparişi tamamla düğmesine basılmadı ve tahsilat yapılmadı. Bir adet ürün ödeme bekleyen sipariş için ayrıldı. Önceki başarısız denemeler uygulamanın mevcut iptal akışıyla iptal edildi.

Ürün silme ve görselli CSV yükleme önce yönetim Worker'ına yayınlandı; yönetim sürümü `e6496def-0763-407d-8fd6-02b9270dc6ab`. Bu çalışma sırasında mevcut dokuz ürün korundu.
