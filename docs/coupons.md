# Kupon ve kategori yönetimi

30 Kasım 2026 tarihinde canlıya alındı.

- Ürün ekleme/düzenlemede kategori açılır listeden seçilir. Yeni kategori, ürün kaydedildiğinde gerçek kataloğa eklenir. Tarayıcı taslağı seçilen kategoriyi ve yazılmakta olan yeni kategori adını korur.
- /kuponlar yalnız Cloudflare Access korumalı yönetim alanındadır. Ekleme, düzenleme, duraklatma ve geçmişi koruyarak silme desteklenir.
- Yüzde, sabit tutar, ücretsiz kargo; sepet/adet minimumu, indirim üst sınırı, ürün/kategori kapsamı, müşteri koşulu, tarih ve toplam/kişi kullanım sınırları sunucuda doğrulanır.
- Bekleyen ödemeler kullanım hakkı ayırır. İptal/süresi dolmuş siparişler sayılmaz. D1 işlemindeki rezervasyon tetikleyicisi eşzamanlı son kullanım yarışını engeller.
- Migration: migrations/0009_coupons.sql. Mevcut ANILAR15 ve HOSGELDIN50 kuralları korunarak veritabanına taşındı.

Doğrulama: 83/83 test geçti. 31 canlı müşteri sayfasında ortak header/footer kontrolü geçti. Müşteri alanında /api/coupons 404. Canlı ANILAR15 kuponu değerleri değiştirilmeden kaydedildi ve yeniden açılarak doğrulandı. Canlı ürün kategori seçenekleri görüntülendi. Gerçek ödeme alınmadı.

Public Worker: 10e35a7c-67f6-4274-9b9d-47263c6f48e6
Admin Worker: 55916532-aa56-4547-9436-bcf3a16d42bd
