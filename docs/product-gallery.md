# Ürün kaydı ve çoklu görsel — 30 Kasım 2026

## Düzeltilen kayıt hatası

Ürün ve kargo formlarındaki name=id kontrolü, HTMLFormElement.id özelliğini gölgeliyordu. Submit dinleyicisi formu tanımadan çıkıyor; tarayıcı formu GET olarak gönderip sayfayı yeniliyordu. Form kimliği getAttribute('id') ile okunuyor. Aynı hata stok/sipariş notu form kontrollerinde de giderildi. HTTP 200 ile dönen Cloudflare HTML oturum sayfası artık başarılı API yanıtı sayılamaz; ürün kaydında doğru id ve product içeren sunucu onayı gerekir.

## Veri koruması

Her ürünün metinleri, fiyat/stok/seçimleri ve başarıyla yüklenen görsel bağlantıları bu tarayıcıda localStorage taslağına kaydedilir. Yenileme/oturum hatası sonrasında Devam et ile geri yüklenir. Ürün listesinde taslakları yönetme alanı vardır. Başarılı kayıt yalnız kendi taslağını temizler. Yeni ürüne form açılırken kalıcı istek kimliği atanır; aynı kaydı tekrar denemek yeni kopya oluşturmaz. Ürün kodu otomatik oluşturulur; kod çakışması 409 ile açıklanır. Türkçe ondalıklı TL girişi desteklenir.

## Galeri

12 fotoğraf; her dosya en fazla 8 MB, JPG/PNG/WebP. Çoklu dosya seçme/sürükleme, kapak seçimi, sıra değiştirme ve galeriden çıkarma. Başarısız bir yükleme diğer yüklenenleri silmez. D1 product_gallery tablosuna sıralı kayıtlar eklenir, ilk fotoğraf products.image olarak korunur. Ürün/galeri/denetim kaydı atomik batch içinde kaydedilir. Mevcut tek görselli ürünler taşındı. Görseller yalnız yayındaki ürünün kapak/galeri referansı varsa müşteriye açılır. Müşteri detay sayfasında küçük görseller ve seçilen görselin büyük önizlemesi vardır; JSON-LD görsel dizisi galeriyi içerir.

## Doğrulama

75 test geçti. Test, gerçek formun id kontrolüyle çakışmasını taklit ederek native submit olayının yakalandığını doğrular. HTTP 200 HTML, kod çakışması, doğrulanamayan başarı yanıtı, taslağın yeniden yüklenmesi, kısmi yükleme hatası, SQL rollback, özel görsel erişimi ve müşteri galerisi kontrol edildi. Mevcut p1 ürünü canlı yönetim UI üzerinden alanları değiştirilmeden kaydedildi; başarı bildirimi görüldü. Yeniden açıldığında alanların önceki değerlerle aynı olduğu doğrulandı. Üretimde örnek/sahte ürün oluşturulmadı. Canlı çoklu yükleme için kullanıcı dosyaları yüklenmedi; çoklu yükleme testleri izole test ortamındadır. Yeni boş ürün formu kullanıcıya açık bırakıldı.

Müşteri Worker: 134aa52a-512b-4c1a-9a41-e24be05e92a1.
Yönetim Worker: 7824dd26-2904-4f5e-9c7c-c4fc7fa3c9bf.
Görsel: docs/product-gallery-live.jpg.
