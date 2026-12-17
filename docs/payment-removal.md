# Ödeme altyapısının kaldırılması

8 Aralık 2026 — canlı sürüm cde7203a-9c9c-44e2-828a-78b178211f13.

- Sepet, ürün seçenekleri, adet değiştirme, silme, kupon ve toplam hesabı korunur.
- Ödeme/teslimat formu, ödeme yönlendirmesi, sağlayıcı logoları, başvuru mesajları ve müşteri ödeme belgesi arayüzü kaldırıldı.
- Checkout, belge üretme/onay ve webhook API uçları kaldırıldı; canlıda 404 doğrulandı.
- Sağlayıcı çağrıları ve planlı ödeme durum sorguları kaldırıldı. Planlı oturum/güvenlik temizliği sürer.
- Ödeme başlatma ve satın alma analitik olayları kaldırıldı; diğer izinli ziyaret/ürün/sepet ölçümü korunur.
- Mevcut SHOPIER_TOKEN Cloudflare secret kaydı kullanıcı talimatıyla korundu. Uygulama bu anahtarı okumaz/kullanmaz. Değeri açılmadı veya değiştirilmedi.
- Geçmiş siparişler ve hukukî kayıtlar veritabanında korunur. Müşteri sipariş yanıtları eski ödeme URL’lerini ve sağlayıcı kimliklerini içermez. Eski migration ve tarihli çalışma belgeleri arşiv niteliğindedir.
- Bu değişiklikte veritabanı migration veya geçmiş kayıt silme işlemi yapılmadı. Üçüncü taraf satıcı hesabı ve oradaki geçmiş işlemler değiştirilmedi.

Doğrulama: 114 mevcut test + kaldırılan uçlar/korunan token/harici istek yapılmaması/sipariş geçmişi için 1 ek test geçti. 32 derlenmiş müşteri sayfasında sağlayıcı markası ve ödeme formu yok. Canlı sepet tarayıcıda 360 TL ürün + 49,90 TL kargo toplamını gösterdi. Sepet içeriğine test sırasında müdahale edilmedi.

Kaynak geri dönüş kopyası: .codex-backups/payment-removal/ . Canlı kod geri dönüşü, kaldırılan ödeme akışını yeniden açabileceğinden ayrıca değerlendirilmelidir.
