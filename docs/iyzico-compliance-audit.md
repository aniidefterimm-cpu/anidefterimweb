# iyzico uygunluk çalışması — 8 Aralık 2026

Canlı sürüm: bf9fbd91-a028-45c0-b183-fafe3b0ca207

| Alan | Sonuç |
| --- | --- |
| Satıcı kimliği | Kullanıcının verdiği Anı Defterim adı, Osmangazi vergi dairesi, onayla yayımlanan vergi numarası, Bursa adresi ve iletişim bilgileri ortak src/business.mjs kaynağından alınır. |
| Resmî unvan / meslek odası | Vergi levhasındaki tam unvanın teyidi ve meslek odası/kuralları bilgileri kullanıcıdan bekleniyor. |
| MERSİS / KEP | Kullanıcı henüz bulunmadığını bildirdi. Bilgi uydurulmadı. Başvuru değerlendirmesi ayrıca gerekir. |
| Stok | Kullanıcı talimatıyla p1–p8 ürünlerine 1 stok tanımlandı. İşlem geçmişine kaydedildi. |
| asas | 43d88b0e-35cb-41db-a93f-38894da8360b yayından kaldırıldı; geçmiş kayıtlar korunur. |
| Ön bilgilendirme | /on-bilgilendirme sayfası, footer ve bilgi menüsüne eklendi. Sepette kişiye/sepetine özel belge hazırlanır. |
| Satış sözleşmesi | Satıcı, alıcı/adres, ürün, seçenekler, adet, birim/satır fiyatı, indirim, kargo ve toplam bilgileri belgeye sabitlenir. |
| Onay | İki ayrı kutucuk gerekir. Hesaba özel D1 checkout_legal kaydı, sunucu tarihi, sürüm, SHA-256 içerik özeti ve metnin tamamı saklanır. Onay ödeme/sipariş değildir. |
| Güncellik | Fiyat, adet, adres, içerik veya sürüm değişirse ya da 1 saatlik belge süresi dolarsa yeniden hazırlama/onay gerekir. |
| Erişim | Yalnız sahibi erişebilir. Anonim erişim 401, başka hesaptan erişim 404. Onaylı metinlerin değiştirilmesi DB trigger ile engellenir. |
| Kalıcı kopya | HTML indirilebilir. Sözleşme kaydı sipariş oluşturma işlemiyle aynı D1 batch içinde siparişe bağlanır. Bağlanan belgeler Hesabım üzerinden indirilebilir. |
| SSL | HTTPS / HSTS / HTTP yönlendirmesi korunur. |
| Ödeme | iyzico seçili, henüz etkin değil. Yeni Shopier ödeme yönlendirmesi kapalı. Gerçek tahsilat ve iyzico dönüş testi yapılamadı. |

## Kontrol kanıtları

- 120 test başarılı. Sahiplik, stok, tutar/adres değişikliği, yanlış hash, eksik onay, süre sonu, değişmez kayıt ve atomik sipariş bağlantısı izole bellek veritabanında sınandı. Sipariş bağlantısı testi sahte sağlayıcı yanıtıyla izole ortamda yapıldı; gerçek ödeme değildi.
- 32 canlı müşteri sayfası ortak header/footer kontrolünden geçti.
- 10 bilgi/yasal sayfa mobil ve masaüstü tarayıcıda açıldı; yatay taşma görülmedi.
- Canlıda p1 sepete eklendi: 360 TL ürün + 49,90 TL kargo = 409,90 TL. Belge düğmesi misafiri girişe yönlendirdi. Test sepeti temizlendi; stok rezervasyonu veya sipariş oluşturulmadı.
- Canlı katalogda 8 ürün, her birinde 1 stok doğrulandı. asas listede bulunmuyor.
- İletişim ve 6 yasal sayfada satıcı bilgileri HTTP üzerinden doğrulandı.
- Resmî logo bandının tarayıcıda yüklendiği doğrulandı (naturalWidth=429).
- Müşteri hesabında canlı sözleşme kabulü yapılmadı. iyzico test/canlı anahtarları ve etkinleştirme sonrası gerçek sağlayıcı akışı ayrıca sınanmalı.

## Dağıtım ve geri dönüş

- Yalnız 0014_checkout_legal.sql uygulandı; eski migration takip uyumsuzluğu nedeniyle toplu apply çalıştırılmadı.
- Değişiklik öncesi D1 dışa aktarımı: .codex-backups/iyzico-legal/before-0014.sql (özel müşteri verisi içerir, yayımlanmaz).
- Stok değişiklikleri .codex-backups/iyzico-legal/authorized-stock.sql içindedir.
- Yeni ödeme kapısı açılmadı; lisans, şirket kaydı, resmî unvan ve başvuru kabulü bu teknik kontrolle doğrulanmış sayılmaz.

Kaynaklar: https://www.iyzico.com/isim-icin/sanal-pos ve https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/mesafeli-sozlesmeler-hakkinda-bilgilendirme
