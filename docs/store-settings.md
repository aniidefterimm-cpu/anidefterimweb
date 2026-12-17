# Mağaza görünümü ve kargo

8 Aralık 2026 tarihinde yayımlandı. [Yönetim ekranı](https://yonetim.aniidefterim.com/magaza-ayarlar) mevcut Cloudflare Access korumasındadır; müşteri sitesine yönetim kodu veya yazma ucu eklenmedi.

## Kargo

Standart bedel 129 TL; indirim sonrası ürün toplamı **1.000 TL ve üzerindeyse** ücretsizdir. Eşik dahil uygulanır. Boş sepet ücretsiz; ücretsiz kargo kuponları geçerlidir. Eşiği 0 yapmak tüm siparişleri ücretsiz kargoya geçirir.

Tarife D1 `settings.storefront.config.shipping` kaydındadır. Sepet ve ödeme aynı sunucu hesabını kullanır. Google ürün akışı, ürün teslimat açıklaması, ortak header, ana sayfa fayda bağlantısı ve yasal teslimat metinleri bu ayardan beslenir. Satış sözleşmesinin kaydedilen sipariş kopyasında o anki tarife yer alır. Önceden oluşturulmuş siparişlerin fiyatı değiştirilmez.

## Üst şerit

En fazla 12 duyuru eklenebilir. Türler: metin, bağlantı, kopyalama düğmesi ve otomatik kargo metni. Duyurular yukarı/aşağı taşınır; sol veya sağ alana yerleştirilir, yayını ve mobil görünürlüğü ayrı ayarlanır. Metinlerde `{threshold}` ve `{fee}` yer tutucuları kullanılabilir. Kopyalama düğmesinin görünen metni ile kopyalayacağı değer ayrı alanlardır. Bağlantı `/urunler` gibi yerel adres veya HTTPS adresi olabilir.

## Banner

Ana sayfanın başında, headerın altında gösterilir. Yayın durumu; üst başlık, başlık, açıklama, düğme ve bağlantı; görsel ve alternatif metin; masaüstü/mobil yükseklik; maksimum genişlik ve tam genişlik; zemin/yazı renkleri, metin hizası ve görsel yerleşimi yönetilir. Boyutlar piksel cinsindedir; uzun metinler alanı büyütebilir, metin kesilmez. JPG/PNG/WebP yüklemeleri en fazla 8 MB'dır. Yerel yükleme ancak kaydedilmiş, yayındaki banner tarafından kullanılırsa anonim okunur. Diğer taslak görseller ve müşteri fotoğrafları özel kalır.

Önizleme kaydetmeden çalışır. Kaydedilmemiş form aynı sekmede taslak olarak korunur; “Taslağı bırak” yayınlanmış ayara döner. “Ayarları kaydet ve yayınla” tüm ayarları birlikte, sürüm kontrolü ve denetim kaydıyla yazar. Eşzamanlı eski sürüm kaydı reddedilir. Geçersiz bağlantılar, negatif ücretler, hatalı renkler ve boyutlar reddedilir. Müşteri HTML'i sunucuda üretilir; JavaScript çalışmadan da güncel duyuru ve banner görünür.

## Kontroller

- 131 otomatik test başarılı: ücret/eşik ve indirim etkileşimi, kalıcı ayarlar, eşzamanlı düzenleme, audit hatasında geri alma, güvensiz içerik, anonim görsel erişimi ve mevcut ödeme/oturum akışları dahil.
- 32 müşteri sayfasında ortak header/footer kontrolü başarılı.
- Canlı bağlantı taraması: 2.050 iç bağlantı, 190 düğme, 39 form için hedef veya işleyici bulundu. Bu statik tarama her olası işlemin uçtan uca denendiği anlamına gelmez.
- Canlı panel: duyuru ekleme, konumlandırma, sıralama, kaldırma, taslağı bırakma, önizleme, kaydetme ve yeniledikten sonra değerlerin korunması doğrulandı. Deneme duyurusu yayımlanmadı; başlangıç ayarları kaydedildi.
- Canlı sepet: 720 TL ürün + 129 TL kargo = 849 TL doğrulandı. Yeni sipariş/tahsilat oluşturulmadı. Ödeme açık kaldı.
- Mobil kırılımda banner yüksekliği ve yatay taşma kontrol edildi; geçici ekran boyutu geri alındı.
- Anonim yönetim sayfası, ayar API'si ve yönetim betiği Cloudflare girişine yönlendiriyor.

Müşteri sürümü: `557cbc69-fbb8-4485-85c4-83c5689468e9`. Yönetim sürümü: `02a54817-ac4b-4338-9356-0fc1becd64ed`. Yeni migration gerekmedi.

## Gönderilen nilüfer tasarımı

Kullanıcının `Web Banner — Fotoğraf Baskı-html.zip` dosyasındaki tek tasarım ana sayfaya uygulandı. Nilüfer çizimleri, üç fotoğraf kartı, renkler ve yerel fontlar korundu; dışa aktarma paketinin React, support ve open-from-disk betikleri üretime eklenmedi. İllüstrasyonlar `src/photo-banner-art.mjs`, kapsamlı stiller `src/photo-banner.css`, fontlar ve beraberindeki lisanslar `src/photo-banner-fonts/` içindedir.

Panelde “Banner tasarımı → Nilüfer · Fotoğraf baskı” seçilebilir. “Nilüfer tasarımını uygula” düğmesi gönderilen içerik ve renkleri önizlemeye yükler; kaydet düğmesi yayımlar. Metinler, ikinci bağlantı, ölçü etiketleri, alt bilgiler, vurgu rengi ve boyutlar düzenlenebilir. Mevcut standart banner ayarları uyumlu kalır.

Başlangıç boyutları masaüstünde 520 px, mobilde en az 620 px; metin uzarsa alan büyür. Mobilde fotoğraf kartları metnin altına geçer. Ana düğme fotoğraf baskı sayfasına, ikinci bağlantı aynı sayfanın boyut/fiyat alanına gider.

132 test başarılı. Canlı panelde tasarım uygulanıp kaydedildi; ana sayfa, mobil kırılım, bağlantı hedefi ve güncel kargo ayarları doğrulandı. Sadece görsel kontrol için açılan yerel sunucu kapatıldı. Müşteri sürümü `c27ecc58-e7e5-4bd0-b142-a145d01883cc`, yönetim sürümü `70105215-e9da-4618-a573-c0cba9e51504`.

## Eklenen üç banner ve geçiş alanı

Mektup Gönder, Mektup Atölyesi / Anadolu Mektupları ve Anı Defteri Workshop’u ZIP dosyalarındaki tasarımlar eklendi. Görseller `src/banner-images/` altında, SVG motifleri mevcut çizim modülünde saklanır. ZIP paketlerinin çalıştırma betikleri üretime alınmadı. Workshop, kullanıcının açıklamasına göre tekrarlanan etkinlik olarak sunulur; tarih/saat/yer yer tutucuları kaldırıldı, “Bilgi al” düğmesi `/iletisim` adresine bağlandı. Mektup Gönder `/mektup-atolyesi`, Mail Club `/mail-club#kulube-katil` adresine gider.

`config.banner` ilk tasarımı, `extraBanners` en fazla altı ek tasarımı korur. Her tasarımın metni, görseli, boyutları ve yayını ayrı düzenlenir. Panelde seçili banner düzenleme, ekleme, kaldırma ve sıralama bulunur. “Gönderilen üç bannerı ekle” aynı tasarımları yeniden çoğaltmaz. Eski tek banner kayıtları uyumludur; yeni migration gerekmez. Yüklenen görsellerin yayın kontrolü ek bannerları da kapsar.

Ana sayfa ilk bannerı sunucuda gösterir. İleri/geri, numaralı seçim, klavye ve dokunma kaydırması istemcide desteklenir. Tek görünür slaytın dışındaki bağlantılar gizlidir. Otomatik geçiş başlangıçta kapalıdır; panelden açılabilir, süre 3–30 saniye arasında ayarlanır. Oynatma/durdurma düğmesi vardır. Hareket azaltma tercihi, odak, imleç ve görünmeyen sekme dikkate alınır. Kontroller sepet/katalog API yanıtını beklemeden başlatılır. Değişen içerik boylarının sayfayı sıçratmaması için aktif tasarımların en büyük yükseklikleri ortak alanı belirler; uzun içerik alanı büyütebilir.

133 test başarılı; son istemci başlatma düzeltmesinden sonra ilgili altı test tekrar geçti. Canlıda üç bağlantının hedefi, dört görselin yayını, panel kaydının yenilemeden sonra korunması, erken düğme tıklaması ve mobil taşmama doğrulandı. Sıralama ve klavye geçişi görsel kontrolden geçti. Geçici yerel görsel kontrol sunucusu kapatıldı. Kargo 129 TL / 1.000 TL eşiği ve ödeme açık durumu korundu.

Son müşteri sürümü: `5184542e-9ac8-439b-916c-321ac9fbb1ab`. Yönetim sürümü: `fa643438-4a64-4614-888a-0fc19a8b25ed`.

## Minimum sepet tutarı

`/magaza-ayarlar` → Kargo ve sipariş koşulları → **Minimum sepet tutarı (TL)** alanı eklendi. D1 `settings.storefront.config.checkout.minimumSubtotal` kuruş cinsindedir. Eski ayarlar 0 ile uyumludur; kullanıcı tutar belirtmediğinden canlıya 0 (alt sınır kapalı) kaydedildi. Pozitif tutar alt sınırı açar, 0 kapatır.

Kural indirim sonrası ürün toplamına uygulanır; kargo dahil değildir. Eşik dahil kabul edilir. Sepetin üstünde minimum tutar ve varsa eksik tutar gösterilir. Kupon, adet veya ürün değişiminde yeniden hesaplanır. Altında ödeme düğmesi kapanır; aynı gerekçe ödeme alanında da görünür. Sunucu doğrudan ödeme isteğinde kuralı tekrar doğrular; başarısızsa sipariş, kupon kullanımı veya stok rezervasyonu oluşturmadan 409 döner. Mevcut siparişlerin bedelleri ve önceden oluşturulmuş ödeme denemeleri değiştirilmez. Mail Kulüp'ün sepetsiz doğrudan satışı bu kuralın dışındadır.

137 test başarılı: indirim, kargo hariç tutar, eşit sınır, 0 ile kapatma, geçersiz ayar ve yan etkisiz sunucu reddi dahil. Son yerleşim değişikliğinden sonra derleme, JavaScript sözdizimi ve 32 sayfa statik taraması geçti. Canlı panelde 0 kaydının yenilemeden sonra korunması; canlı sepette bu durumda uyarının gizli ve ödemenin açık kalması doğrulandı. Canlı müşterilere keyfî bir pozitif alt sınır uygulanmadı; pozitif sınır senaryoları izole test verisinde doğrulandı.

Müşteri sürümü: `f319f4e5-64b5-4e9c-9be2-9bc930bbc183`. Yönetim sürümü: `64d0efa4-5efa-400f-b157-b92dc544ea5e`. Yeni migration gerekmedi.
