# Sipariş denemeleri için otomatik temizlik

11 Aralık 2026

Kapsam: Kullanıcı, süresi dolan/iptal olan ödeme denemelerinin paneli ve dinamik ürünlerin Shopier mağazasını karıştırdığını belirtti. Shopier PAT ile ürün GET ve PUT istekleri 403 döndü. Kullanıcı “Şimdilik panel temizliğini tamamla” seçeneğini seçti. Bu tur yalnız panel/sipariş yaşam döngüsünü tamamlar; Shopier pasifleştirmesi tamamlanmış gibi gösterilmez.

Politika: Yeni ödeme denemesi 30 dakika geçerli. Her dakika çalışan yerel yaşam döngüsü işi süresi geçen ödenmemiş denemeyi expired yapar. Stok rezervasyonu mevcut transaction/trigger ile bir defa çözülür. Kapanmış ödenmemiş kayıt 24 saat sonra normal yönetim/müşteri listelerinden geri alınabilir arşive taşınır. Kalıcı DELETE, fotoğraf/R2 silme, sözleşme veya ödeme kaydı silme yok. Başarılı ödemeler, iadeler, doğrulanmış sağlayıcı sipariş numarası/tahsilatı veya çözümlenmemiş ödeme bildirimi olan kayıtlar arşivlenmez. Ödeme inceleme/paid bildirimi geldiğinde DB trigger arşivi kaldırır. Sipariş normal üretime geçmek için mevcut doğrulamalara tabidir.

0019 migration closed_at ve archived_at alanlarını ve closure/payment reveal triggerlarını ekler. Mevcut expired kayıtların eski son ödeme zamanı bilinir. Önceden iptal zamanı kaydedilmemiş iptal kayıtları için 24 saatlik sayaç kurulum anından başlar. Ödeme bağlantısı olan eski legacy pending kayıtlar, kaydedilmiş bir tahsilat/sağlayıcı siparişi yoksa kendi geçmiş son ödeme zamanına göre kapatılır. Paid statüsündeki legacy kayıtlar korunur. Archive veriyi fiziksel olarak silmez.

Yönetim Siparişler/Üretim/Kargo listelerinde politika açıklaması ve Güncel siparişler/Arşiv bağlantıları bulunur. Arşiv: /siparisler?archive=1. Arşivden çıkar düğmesi Access korumalı POST /api/orders/restore ile kaydı geri getirir; geri getirilen kapanmış denemeye yeni 24 saat görünürlük verir, stok/sipariş aşamasını tekrar açmaz. Ana dashboard, rapor sipariş sayıları ve müşteri geçmişleri normalde arşiv kayıtlarını içermez.

İlk yetkili canlı çalıştırma: toplam 4 eski expired ödeme denemesi arşivde; 0 görünür pending, 5 görünür cancelled, 1 delivered (önceki TEST siparişi). Beş iptal kaydının tarihi önceden tutulmadığı için kurulumdan 24 saat sonra koşulları sağlıyorsa arşivlenir. Başarılı siparişlere, Shopier normal ürünlerine ve Mail Club ürününe işlem yapılmadı. Shopier'e sadece açıkça yerel D1 ile eşleşen iptal geçici ürün 54022179 için stockQuantity=0/customListing=true denemesi yapıldı; 403 nedeniyle değişmedi. Kullanıcının aşama kararı sonrası ek sağlayıcı değişikliği yapılmadı.

154 test geçti: 30 dakikalık kapanış, tek stok iadesi, ücretli/iadeli/çözümlenmemiş kayıtların korunması, legacy kapanış, arşiv listelemesi/geri getirme, geç ödeme görünürlüğü ve dashboard tutarlılığı. Canlı sağlık 200/paymentConfigured=true.

Canlı public sürümü: 2fa5832e-f562-48fe-b193-88df5d632f9a. Admin: 1d4a39c4-b83c-4065-9e2e-4f17b7327a85. Cron * * * * * korunur. Yalnız 0019 SQL dosyası uzakta uygulandı; eski migrationlar topluca uygulanmadı. İlk çalıştırma kanıtı .codex-audits/order-lifecycle-first-run.json.

Shopier sonraki adım: products read/write yetkili SHOPIER_TOKEN gereklidir. Mevcut kodda API'den kesin başarısız kart ödemesi olayı alınmadığı için tarayıcı kapatmayı anında başarısız ödeme saymak güvenilir değildir. Ödeme bitti/iptal/timeout kapatma ve özel listeleme görünürlüğü yetkiler tamamlanınca ayrı doğrulanmalıdır. Bu tur instant pasifleştirme sözü verilmedi. Güncel resmi ürün PUT/POST şemaları .codex-audits/*-cleanup-current.json dosyalarına kaydedildi.
