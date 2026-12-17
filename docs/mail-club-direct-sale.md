# Mail Club doğrudan satış

8 Aralık 2026 tarihinde hazırlandı ve canlıya alındı.

- Shopier ürün kimliği: `53976213`.
- Ürün: [Mail Club – Anadolu Mektupları | 1 Aylık Fiziksel Mektup](https://www.shopier.com/53976213).
- Fiyat: 500 TL / bir aylık gönderim; kargo ücretsiz, satıcı öder.
- Kullanıcının belirlediği başlangıç stoğu: 1.000. Stok dış satış platformunda takip edilir; sınırsız stok iddiası gösterilmez.
- Tek fiziksel ürün oluşturuldu. D1 `settings.mail_club_product` oluşturma kaydı aynı işlemin yeniden ürün oluşturmasını önler. Belirsiz sonuçta otomatik POST tekrarı yoktur. PAT Cloudflare secret deposunda kaldı.
- Ürün oluşturma yanıtında fiyat, para birimi, kargo ve stok kontrol edildi. Ürün sayfasında 500 TL ve ücretsiz kargo ayrıca görüldü. Aylık gönderim bilgisi açıklamaya yazıldı; 1–3 günlük gönderim taahhüdü eklenmedi (`dispatchDuration` atanmadı, sağlayıcı 0 döndürdü).

Mağazanın `/mail-club` sayfasında dört “Satın al” bağlantısı doğrudan bu URL'ye gider. Siteye giriş, site sepetine ekleme veya D1 `pending_payment` siparişi oluşturma adımı yoktur. Satış ve sipariş bu akışta Shopier hesabında tamamlanır; mevcut fotoğraf baskısı için siparişe özel ürün/ödeme akışından ayrıdır. Bu ürün için yerel üretim kuyruğuna sipariş aktarımı eklenmedi.

Her satın alma bir aylık gönderimi kapsar; otomatik yenileme veya tekrar kart tahsilatı başlatılmaz. Bu bilgi ürün açıklamasında ve mağaza sayfasında yer alır. Ücretli satış açıldığında eski ön kayıt formu ve açılış duyuruları sayfadan kaldırılır; geçmiş ön kayıt verileri ve API'si korunur. Müşterinin gördüğü düğmelerde sağlayıcı adı yazmaz.

Panelde Mail Kulüp fiyatı 500 TL olarak kaydedildi (tarife sürümü 4); fotoğraf/defter/mektup fiyatları korundu. Sayfa, kaydedilmiş satış ürününün fiyatıyla tarife eşleştiğinde doğrudan bağlantıyı gösterir; farklı fiyat veya güvenilmeyen URL için bağlantı açılmaz. Gelecek fiyat değişikliklerinde hem dış satış ürününün hem mağaza tarifesinin güncellenmesi gerekir; otomatik dış ürün fiyat senkronizasyonu eklenmedi.

SEO açıklaması, teslimat/satış metinleri ve sipariş belgesi kopyalarındaki kulüp tutarı güncel tarifeye bağlandı. “Satın al” tıklaması izin verilmişse Analytics `begin_checkout` ve Meta `InitiateCheckout` gönderir; sepete ekleme veya tamamlanmış satın alma olayı uydurulmaz.

135 test başarılı. Canlıda dört bağlantı, 500 TL, eski ön kayıt metinlerinin ve görünür sağlayıcı adının yokluğu, ürün sayfasına gerçek yönlendirme, ücretsiz kargo ve ortak 32 sayfa header/footer kontrol edildi. Gerçek tahsilat yapılmadı. Mağazanın diğer ödeme akışı açık kaldı.

Müşteri sürümü: `ff25a8d1-f2a3-47f1-b907-03bb7edc9693`. Yönetim sürümü: `45e87b5b-8781-4ada-9b65-a717665e8c24`. Yeni migration yoktur. Oluşturma sonucunun secret içermeyen kaydı `.codex-audits/shopier-implementation/mail-club-product-result.json` dosyasındadır.
