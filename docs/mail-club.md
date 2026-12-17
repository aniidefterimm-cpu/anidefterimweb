# Mail Kulüp

- Aylık ücret: 350 TL, kargo ve tüm giderler dahil (kullanıcı onayı).
- Gönderim: her ayın ilk iş günü. Bu, teslimat günü taahhüdü değildir.
- Her ay farklı konseptte fiziksel mektup.
- Görsel referans: https://www.posthouseos.com/ — aylık fiziksel mektup kulübü yaklaşımı; mevcut Anı Defterim renkleri ve ortak header/footer korunur.
- Açılış ön kaydı ayrı D1 mail_club_waitlist tablosuna açık onayla yazılır, aynı e-posta tekrar eklenmez, genel bültene eklenmez. Yönetim /pazarlama ekranında filtrelenip sayfalı CSV olarak alınabilir. Yedekleyici şemayı otomatik keşfeder.
- Otomatik aylık tahsilat, ücretli abonelik oluşturma, aylık üye gönderi grupları ve iptal portalı henüz uygulanmadı. Mevcut Shopier kodu tek seferlik sipariş ödemesidir. Sayfa açıkça ön kayıt durumundadır; kart bilgisi alınmaz ve ödeme oluşturulmaz.

## Canlı doğrulama — 30 Kasım 2026

- D1 tablo ve indeks uygulandı.
- Müşteri Worker sürümü: 8c0770b5-7feb-4600-a6a1-c6f1eb6e84ab.
- Özel yönetim Worker sürümü: c51d9c7f-b1d4-41d1-9f59-3a0ddbe20a99.
- 64 test geçti. Yeni kayıt izni, geçersiz e-posta, aynı kaydın tekrarı, farklı kaynaktan istek, genel bültenden ayrım ve yönetim listeleme doğrulandı.
- Canlı ölçüm/CSS dosyaları kaynakla karşılaştırıldı. Canlı API geçersiz e-postayı 400 ile reddetti; ön kayıt listesi dışarıya açılmadı (GET 404). Üretime deneme aboneliği eklenmedi.
- Masaüstü ve mobil düzen, tek header/footer, yatay taşma olmaması, formun zorunlu e-posta/onay alanları ve sıfır tarayıcı JS hatası kontrol edildi. Görsel: docs/mail-club-live.jpg.
- Ücretli abonelik ve otomatik aylık tahsilat bağlı değildir; sayfa ücretsiz ön kayıt durumunu açıkça gösterir.

## Bölüm genişletmesi — 30 Kasım 2026

Referans akışına göre sayfa 12 bölüme çıkarıldı: giriş, 6 özellik kartı, kulüp hikâyesi, fiziksel mektup deneyimi, 3 adımlı işleyiş, aylık hazırlık/gönderim akışı, marka notu, 4 farklılık, ön kayıt/aylık plan fiyat kartları, 9 SSS, iletişim ve ön kayıt formu. Yeni bölümlere sayfa içi menü eklendi. Gerçek olmayan müşteri yorumu veya abonelik yeteneği eklenmedi.

CSS sözdizimi, bağlantı hedefleri, tekil ID ve form, ortak 31 sayfa header/footer kontrolü geçti. Canlı DOM üzerinde 12 bölüm, 6 özellik ve 9 SSS doğrulandı. 314 CSS piksel genişlikte yatay taşma yok. Tam sayfa görsel kontrolü yapıldı. Canlı Worker: 62cee97d-cd51-4bb3-9091-9571a5219c31.
