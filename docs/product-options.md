# Ürün varyasyonları ve eklentileri

30 Kasım 2026: canlıya alındı.

Yol: Yönetim → Ürünler → Düzenle → Varyasyonlar ve eklentiler.

Hazır seçenekler ürün bazında açılıp kapatılır ve fiyatlandırılır. Anı defterinde boyut, sayfa, kâğıt ve baskı; fotoğraf baskısında boyut, yüzey, stil, ton ve not; mektupta kâğıt, yazı tipi/boyutu, zarf, mühür, balmumu, fotoğraf ve hediyeler desteklenir. Fotoğraf boyutu en az bir ölçü içermelidir. Fiziksel atölye ölçüleri/stilleri mevcut üretim türlerinden seçilir.

Özel gruplar tek seçimli varyasyon veya çok seçimli eklenti olabilir. Grup/seçenek ekleme, kaldırma, aktiflik, zorunluluk, isim ve fiyat farkı desteklenir. Kimlikler sabit kalır. En fazla 12 grup, grup başına 30 ve toplam 100 özel seçenek. Tüm değişiklikler Ürünü kaydet ile atomik olarak ürün, galeri ve işlem kaydıyla yazılır. Kaydedilmemiş seçenekler ürün taslağında saklanır.

Fiyat farkları kuruş olarak tutulur. Özel eklenti fiyatı ürün/set başına; fotoğrafın hazır yüzey/stil/ton/not fiyatları fotoğraf başına hesaplanır. Fotoğraf ve mektup hazır seçeneklerinde boş fiyat genel tarifeyi kullanır. Ürüne özel fotoğraf boyutu birim fiyatı, o boyut için genel paket fiyatından önceliklidir. Ürün stok havuzu ortaktır; varyasyona ayrı stok tanımlanmaz.

Sunucu müşteri fiyatını veya etiketini kabul etmez; seçenek kimliklerini kayıtlı ürün tarifesinden doğrular. Kaldırılmış/pasif seçenekler satın alınamaz. Geçersiz eski sepet satırı uyarıyla gösterilir ve kaldırılabilir; ödeme engellenir. Siparişe seçenek adı ve ücretinin o andaki kopyası yazılır. Sonraki değişiklikler sipariş tutarını değiştirmez. Katalog, ürün, sepet, kupon, ödeme, üretim iş emri ve Merchant/JSON-LD fiyatları aynı seçenek hesabını kullanır.

Migration: migrations/0010_product_options.sql. Products.options nullable JSON; eski kayıtlar mevcut varsayılan seçenekleri kullanır. Yeni tablo veya örnek ürün oluşturulmadı.

Doğrulama: 89/89 test geçti. İzole bellek veritabanında gerçek yönetim API'si ve müşteri Worker'ı ile tarayıcıdan varyasyon oluşturuldu: 45,50 TL kutu seçimi 360 TL ürünü 405,50 TL yaptı ve sepete aynı tutarla yazıldı. Çoklu eklenti ve kaldırılmış hazır eklentinin görünmemesi doğrulandı. Canlı P1 ürünü ayarları değiştirilmeden kaydedildi; önceki ve sonraki ürün verisi anahtar sırasından bağımsız karşılaştırılarak eşit bulundu. Canlı müşteri fiyatları: defter 360 TL, fotoğraf 34'lü paket 238 TL, mektup 340 TL. 31 canlı sayfada ortak header/footer ve canlı SEO kontrolleri geçti. Gerçek ödeme alınmadı.

Public Worker: be7ee09f-98c7-435b-aa3a-9cb9a4b6e8bd
Admin Worker: bf5f7206-186c-452c-b3b2-80ddb4314b3e
