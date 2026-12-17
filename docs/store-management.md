# Mağaza yönetimi: beş alanın tamamlanması

30 Kasım 2026 tarihinde canlıya alındı. Migration: migrations/0011_store_management.sql.

## Telemetri

Tüm bilgi/SEO/Mail Kulüp sayfaları, bilinen yönlendirmeler, sitemap, Merchant akışı ve Mail Kulüp kayıt API'si kapsama alındı. Tarayıcı çalışma hataları, yakalanmamış işlemler ve aynı kaynaktaki dosya yükleme hataları günlük sayfa/tür/adet toplamıyla kaydedilir. Hata mesajı, stack, URL sorgusu veya kişisel içerik gönderilmez. Bir sayfadan en fazla 10 kayıt; sunucuda ayrıca hız sınırı uygulanır. Panelde tarayıcı hata özeti, tablo ve CSV vardır. Eski tarihler için tarayıcı hata verisi oluşturulmaz. Gizlilik sayfası teknik ölçümü açıklar.

## Fotoğraf fiyatı

Yönetim listesi ve fotoğraf ürün düzenleyicisi, müşteri kataloğuyla aynı 34 fotoğraflık referans paketi hesabını kullanır. Düzenleyicide tarifeye etkisi olmayan eski temel fiyat alanı gösterilmez. Referans ürünün boyut/eklenti ayarlarını hesaba katar. Merchant akışı, sunucuda ilk render edilen ürün fiyatları ve müşteri fiyatı ortak hesapla üretilir. Kategori adı değiştiğinde de fotoğraf türü ve hesap korunur.

## Fiyat yönetimi

Fotoğraf ve mektuba ek olarak defter boyut/sayfa/kâğıt/baskı genel ek ücretleri ve Mail Kulüp aylık bedeli /fiyatlar ekranından yönetilir. Ürüne özel fiyat açıkça tanımlıysa genel tarifeden önceliklidir; boş değer genel tarifeyi kullanır. Sürüm denetimi eski ekranların yeni fiyatları ezmesini engeller. Mail Kulüp ücreti sayfa içeriği ve SEO açıklamasına sunucuda uygulanır; statik ETag ve içerik uzunluğu kullanılmaz. Ücret değiştirmek ücretli aboneliği etkinleştirmez. Önceki sipariş tutarları korunur.

## Kategori yönetimi

Bağımsız kategori ekleme, yeniden adlandırma, yukarı/aşağı sıralama ve başka kategoriye taşıyarak kaldırma desteklenir. Boş kategoriler ürün olmadan oluşturulabilir ve seçilebilir. Kategori adı ile ürünün üretim türü birbirinden ayrıldı. Eski adlar alias olarak tutulur. Yeniden adlandırma ve taşıma ürünleri ve kategori kapsamlı kuponları aynı işlemde günceller. Sürüm guard'ları ve denetim kaydı transaction içinde çalışır. Silme ürün kayıtlarını silmez.

## Bülten kuponu

HOSGELDIN50 bülten üyeliği gerektirir. Giriş yapılan hesabın e-postası üyelik listesiyle eşleşmelidir. Kural sepet hesabında ve atomik sipariş/kupon rezervasyonu sırasında yeniden denetlenir. Kupon düzenleyicisine bülten üyeliği koşulu eklendi. İlk sipariş ve kişi sınırları devam eder.

## Doğrulama

97/97 test geçti. İzole bellek veritabanıyla tarayıcıdan kategori oluşturma/adlandırma/sıralama/silme, genel defter ücretinin müşteri fiyatına yansıması ve Mail Kulüp fiyat değişikliği denendi. Fotoğraf düzenleyicisinde eski fiyatın gizlendiği ve referans fiyatın doğru olduğu görüldü. Canlı kategori mevcut adı değiştirilmeden, HOSGELDIN50 de mevcut kuralları korunarak kaydedildi. Canlı panel fotoğraf referansı ve müşteri sayfası 238 TL; Mail Kulüp 350 TL. Canlı telemetride bilgi sayfaları ve /mail-club kayıtları görüldü. 31 canlı sayfada ortak header/footer, SEO/Merchant/sitemap ve Cloudflare Access kontrolleri geçti. Ürün adları, stok ve satış bedelleri değiştirilmedi; gerçek ödeme veya sahte üretim verisi oluşturulmadı.

Public Worker: 8d9c7633-6749-48c9-9275-3cf29115b437
Admin Worker: 4f29976a-b837-431b-8cf2-9dfd8f2a824f
