# Yayın doğrulaması — 28 Kasım 2026

## Bilgi sayfaları

- 19 bilgi sayfası içerikleriyle yayımlandı. Ortak header, bilgi menüsü ve footer eklendi; tüm müşteri sayfalarının footer bağlantıları bu sayfalara bağlandı.
- Kullanıcının verdiği e-posta, telefon ve 1–3 günlük tahmini kargo süresi kullanıldı. Verilmeyen ticari unvan ve açık adres uydurulmadı; ilgili yasal sayfalarda eksik kimlik bilgisi açıkça belirtildi.
- 19 canlı sayfada HTTP 200, tek header/footer/H1, canonical adresi ve iletişim bilgileri doğrulandı. Yerel içerikte 1.038 bağlantı kontrol edildi; kısa adres yönlendirmeleri de canlıda doğrulandı.
- 18 mevcut backend/izolasyon testi ve canlı müşteri/Cloudflare Access kontrolleri geçti.
- 375 CSS piksel mobil görünümde yatay taşma olmadığı DOM ölçümüyle doğrulandı. Görsel ekran kontrolü, Windows'ta aktif adres doğrulanamadığı için bilgisayar kullanım aracı tarafından durduruldu; ekran görüntüsüyle görsel onay tamamlanamadı.

## Güncel: yönetim izolasyonu ve Cloudflare Access

- Yönetim ayrı `ani-defterim-yonetim` Worker'ına ve `yonetim.aniidefterim.com` adresine taşındı. Yönetim dosyaları ve API adresleri müşteri build'inden çıkarıldı.
- Müşteri hostundaki eski yönetim sayfaları, API ve JS adresleri canlıda 404 döndü.
- Yönetim Worker'ında All traffic + Cloudflare account members etkin; oturum 1 saat. JWT imzası, uygulama AUD, issuer, süre ve sahip e-postası Worker'da ayrıca doğrulanıyor.
- Kimliksiz yönetim HTML, API, JS ve fotoğraf istekleri Cloudflare girişine 302 yönlendi; müşteri D1 health 200 kaldı.
- Mevcut Cloudflare hesap oturumuyla ayrı panel ve yönetim verileri açıldı. Müşteri oturumu Access yerine geçmiyor.
- İki Worker'ın workers.dev ve preview URL'leri kapalı. Yönetim yanıtları no-store/noindex.
- 18 test geçti; Access JWT, tüm özel dosyaların korunması ve müşteri build izolasyonu kapsandı.
- Shopier henüz bağlı olmadığı doğrulanarak ortak veri şifreleme anahtarı iki Worker secret deposuna aktarıldı; anahtar diske veya loga yazılmadı.

Önceki kayıtlar geçmiş bağlamıdır; yönetimin güncel giriş yöntemi yalnız Cloudflare Access'tir.

- Cloudflare Worker `ani-defterim`, D1 `ani-defterim`, özel R2 `ani-defterim-private-photos` bağlandı.
- `aniidefterim.com` ve `www.aniidefterim.com` custom domain dağıtımı başarılı; www kök alan adına 308 yönleniyor.
- 9 backend testi geçti: fiyat/kupon hesaplama, AES-GCM anahtar şifreleme, üyelik/yetki/CSRF, özel fotoğraf sahipliği ve misafirden üyeye aktarım, sepet ayrımı, atomik stok geri alma, admin erişimi, Shopier idempotency/ödeme tutarı eşleştirme, mektup aksesuar fiyatı.
- Yerel tarayıcıda yönetici girişi, ürün stok kaydı, kişiselleştirme, ürün ekleme, sepet tutarı ve ödeme bekleme durumu doğrulandı. Yerel QA stok değişikliği canlıya taşınmadı.
- Canlı sayfalar ve CSS/JS 200; health D1 sorgusu başarılı; anonim admin erişimi reddedildi.
- Canlı yönetici girişi, 8 ürün, sıfır başlangıç stoğu ve Shopier bekleme durumu doğrulandı.
- Canlı R2'ye sentetik tek piksellik test PNG'si yüklendi, aynı baytlarla geri okundu, anonim erişimin reddedildiği doğrulandı ve test dosyası silindi. Test oturumu kapatıldı.
- Mevcut yerel/üst DNS çözümleyicisi önceki silmeden kalan NXDOMAIN sonucunu tuttuğundan canlı HTTPS kontrolleri 1.1.1.1 çözümlemesi ile yapıldı. TLS sertifikası ve hostname doğrulaması açık kaldı. 1.1.1.1 ve 8.8.8.8 yeni alan adı kayıtlarını döndürüyor.

## Bekleyen harici bağlantı

Shopier başvurusu henüz onaylanmadı. Gerçek anahtar veya gerçek para ile ödeme testi yapılmadı. Yönetim > Shopier Bağlantısı alanı hazır; geçerli ürün/sipariş izinli PAT eklendiğinde ödeme bağlantısı etkinleşir. Gerçek stoklar Ürün ve Stok ekranından girilir.

## Google ile giriş — 28 Kasım 2026

- Google Console'daki mevcut `Ani Defterim` projesi ve `Anı Defterim Web` istemcisi doğrulandı; uygulama In production / External, site origin'i zaten yetkili.
- Giriş, kayıt ve yönetici giriş sayfalarına resmî Google Identity Services düğmesi bağlandı. İstemci sırrı veya ek Google API izni gerektirmeyen ID token yöntemi kullanılıyor.
- Toplam 14 test geçti; yeni testler RS256 imza, issuer/audience/expiry/nonce/e-posta doğrulaması, tarayıcı bağlama, nonce tekrar kullanımı, mevcut Gmail hesabı/rol eşleştirme ve CSRF korumasını kapsıyor.
- Canlı Google yapılandırması, güvenli nonce cookie'si, sahte credential reddi ve giriş sayfalarının CSP ayarları doğrulandı.
- Canlı tarayıcıda mevcut Google hesabıyla giriş tamamlandı; kullanıcı mevcut `Anı Defterim Yönetimi` hesabına eşleşti ve `/hesabim` açıldı.
- Google Console'daki mevcut istemci ve izin ayarları değiştirilmedi. İstek yalnızca openid/email/profile kapsamlarını içeriyor; Google erişim/yenileme token'ı saklanmıyor.

## Yönetim UX ve ürün görselleri — 28 Kasım 2026
- Yönetim arayüzü: sabit menü, durum özetleri, ürün arama/kategori/stok filtreleri, fotoğraflı liste, mobil ürün kartları, odak kontrollü düzenleme yan paneli, kaydedilmeyen değişiklik uyarısı, sipariş durum filtreleri ve kargo takip formu.
- Ürün görseli yükleme: yalnız Access korumalı yönetim Worker’ında POST /api/product-images; JPG/PNG/WebP, 8 MB sınırı, içerik imzası kontrolü, R2 catalog/ alanı ve D1 product_images kaydı. Özel müşteri fotoğraflarından ayrı sorgu ve nesne yolu.
- Yükleme önizlemesi özel yönetim API’sinden açılır. Mağazanın salt okunur /media/products/:id yolu yalnız yayındaki bir ürünün kullandığı görseli gösterir.
- 21 test geçti; yükleme, geçersiz/büyük dosya reddi, taslak/yayındaki görsel erişimi ve müşteri fotoğrafı izolasyonu doğrulandı. Güncellenen izolasyon ve yükleme testleri tekrar geçti (7/7).
- Canlı tarayıcı: Cloudflare oturumu ile yeni ürün ekranı, anlık arama, düzenleme paneli, dosya seçimi ve “Yüklendi” durumu görüldü. Test için kullanılan 68 baytlık sentetik PNG ürüne kaydedilmedi; yalnız bu test nesnesi ve metadata kaydı sonrasında temizlendi. Mevcut ürünler/stoklar değiştirilmedi.
- Canlı anonim kontroller: eski müşteri admin yolları 404; özel yönetim sayfaları ve API’ler Access girişine yönleniyor; mağaza ve veritabanı sağlık kontrolü başarılı.
- Yayınlar: mağaza 6049dcf1-9003-4e42-899a-e312571da500; yönetim 36390c36-aefb-4259-9ec5-f300e3f9ac04. Migration 0005 canlıda uygulandı.

## Shopier ayar ekranının kaldırılması — 28 Kasım 2026
Yönetim panelindeki Shopier menüsü, PAT giriş formu ve istemci tarafındaki ayar istekleri kaldırıldı. /api/settings ve POST /api/integrations/shopier yönetim Worker’ından kaldırıldı; yetkili kullanıcı için de 404 testi geçiyor. Anahtar onay sonrasında yalnız mağaza Worker secret ortamında yapılandırılır. Müşteri ödeme kodu değiştirilmedi. 22 test geçti; canlı Cloudflare Access yönlendirmeleri ve mağaza sağlık kontrolü doğrulandı.

## Fotoğraf baskı stüdyosu UX — 29 Kasım 2026
- Boyut kartları sayfanın üstünde: 10×15, 13×18 ve 10×10 cm. Açılır menüler yerine mat/parlak yüzey, kenarlıksız/beyaz kenarlı/Polaroid stil ve orijinal/siyah-beyaz/sepya ton kartları.
- Yerel dosya seçici görünümü yerine özel fotoğraf yükleme alanı, sürükleyip bırakma, çoklu yükleme, dosya bazında hata ve ilerleme durumu. 35 fotoğraf / fotoğraf başına 10 MB sınırı korunur.
- Canlı kadraj, çerçeve ve ton önizlemesi; Polaroid için isteğe bağlı not. Paket özeti seçime göre güncellenir. Görseller özel müşteri fotoğrafı deposunda kalır.
- Yeni finish alanı ve boyut/stil/ton seçenekleri sunucuda doğrulanır; sepete, taslağa ve baskı iş emri kişiselleştirmesine kaydedilir. Taslak açıldığında paket ve seçenekler geri yüklenir. Fiyat ve stoklar değiştirilmedi.
- Ortak başlık kullanıldı; eski sayfadaki sabit örnek sepet toplamı ve aynı gün üretim bandı kaldırıldı.
- Doğrulama: 23/23 test, fotoğraf tercihlerinin sepet/taslak turu ve geçersiz seçenek reddi dahil başarılı. Canlı masaüstü/mobil seçim kartları, özet güncellemesi, Polaroid notu ve stoksuz paket uyarısı görüldü. Canlı erişim/mağaza sağlık kontrolleri geçti. Son ek ekran görüntüsü denemeleri zaman aşımına uğradı; daha önce alınan masaüstü görüntüsü docs/photo-studio-desktop.jpg dosyasında.
- Canlı Worker sürümü: dd2e8902-0727-4f12-bc30-8b5e770bf050.

## Ortak header ve footer — 29 Kasım 2026
Ana sayfanın header’ı src/store-header.html ortak şablonuna alındı; ana sayfada kullanılan sharedFooter tüm müşteri sayfalarına uygulanır. Eski sayfa üst bantları ve farklı header’lar kaldırıldı; sabit header için bırakılmış üst boşluklar düzenlendi. Bilgi sayfaları dahil 28 sayfa aynı header/footer HTML’ini ve ortak yazı tiplerini kullanır. Menü, arama, hesap, favoriler ve sepet sayaçları ortak çalışır; mobil arama açılıp kapanır. Yönetim uygulaması ayrı kalır.
Doğrulama: node scripts/verify-store-chrome.mjs --live ile 28 yerel çıktı ve 28 canlı adresin header/footer eşitliği, tekil kontrolleri ve CSS bağlantısı doğrulandı. Canlı erişim ve Cloudflare Access kontrolleri geçti. Tarayıcıda iletişim sayfasındaki ortak header, mobil aramayı açma ve keten aramasıyla ürün listesine yönlenme görüldü. Ekran görüntüsü kaydetme denemesi zaman aşımına uğradı.
Yayın: 197696d2-d337-4e5e-8823-f0fe44c16a5e.

## Mektup Atölyesi işlevselliği — 29 Kasım 2026
- Çalışmayan şablon, yazı tipi, renk ve önizleme kontrolleri yerine çalışan mektup editörü kuruldu. Dört hazır metin; alıcı/başlık/imza; dört yazı tipi (el yazısı için Caveat), 12–18 punto ve karakter/kelime sayacı.
- Kâğıt/zarf/mühür/balmumu seçimleri, iki harfe kadar monogram, açık/kapalı zarf ve mektubun tamamını gösteren erişilebilir dialog. Mobil düzen ve bölüm bağlantıları.
- Tek fotoğraf yükleme/değiştirme/paketten çıkarma, sürükleyip bırakma, 10 MB ve MIME doğrulaması, durum/hata mesajları. Paketten çıkarma mevcut fotoğraf nesnesini veya başka taslak/sipariş referanslarını silmez.
- Botanik kâğıt +25 TL, fotoğraf +40 TL, kuru çiçek +35 TL, açacak +55 TL mevcut fiyatları korundu. Adet ve stok kontrolleri; sunucuda izinli seçenek, monogram, alıcı ve metin doğrulaması. Sipariş kişiselleştirmesi imza/punto/monogramı da taşır; set adedi sepet adedinden sunucuda atanır.
- Sekmede otomatik kayıt ve yenilemede geri yükleme; pagehide ile son karakter de yazılır. Hesap taslağı tüm seçimleri saklar; mevcut taslak kaydı yalnız sahibi tarafından güncellenebilir. Taslak açılışında tercihler ve fotoğraf geri gelir.
- Doğrulama: 24/24 test geçti; yeni test taslak güncelleme/başka kullanıcı erişiminin reddi, tüm mektup tercihleri, yanlış seçim reddi ve fiyat hesabını kapsar. Tarayıcıda şablon, yazı tipi, canlı metin, imza, aksesuarlar, 2 set için 910 TL, tüm seçimlerin geri yüklenmesi, ED monogramının anında yenilemede korunması ve büyük önizleme doğrulandı. Mobil editör görüntüsü docs/letter-workshop-mobile.jpg. Gerçek sipariş/ödeme oluşturulmadı; canlı mektup seti stoğu 0 olduğu için sepete ekleme kapalıdır, taslak hazırlama kullanılabilir.
- 28 canlı sayfanın ortak header/footer kontrolü ve mevcut Cloudflare Access/mağaza sağlık kontrolleri geçti.
- Canlı sürüm: a6d8ace7-bdf8-4795-8713-5434c872b041.

## Mock içerik ve işlevsiz kontrol taraması — 29 Kasım 2026
- Ana sayfa, ürün listesi, ürün detayı, giriş ve kayıt içerikleri çalışan bileşenlerle yenilendi. Ürünler doğrudan canlı products API’sinden çizilir; yönetimde yeni eklenen ürünler sabit 8 kart sınırına takılmaz. Fiyat, başlık, açıklama, stok ve fotoğraf D1 verisini kullanır.
- Sahte yıldız/yorum/sipariş rakamları, indirim yüzdeleri, örnek kampanyalar ve karşılığı olmayan galeri sekmeleri kaldırıldı. Gerçek yorum/satış verisi varmış gibi gösterilmez. Katalogda karşılığı olmayan çerçeve/poster menüsü kaldırıldı; kategori bağlantıları gerçek filtrelere bağlandı.
- Arama, kategori/fiyat/stok filtresi, URL ile saklanan filtreler, fiyat/ad sıralaması, favori ekleme/çıkarma, boş sonuç ve sıfırlama akışları. Gerçek ürün görseli büyütme dialog’u, defter seçenekleri ve temsili isim önizlemesi, adet kontrolü, native ürün/teslimat/iade panelleri ve gerçek ilgili ürün linkleri.
- Giriş/kayıt formu, şifre göster/gizle, Google GSI ve gerçek destek linkleri. E-posta sıfırlama servisi olmadığı halde işlem yapıyormuş gibi duran düğme yerine Google ile devam/destek açıklaması. Bülten gerçek newsletter tablosuna izinle kaydolur; e-posta gönderim servisi kurulmuş gibi gösterilmez.
- Sepet adet düzenlemesi güncel stok/aktiflik/sahipliği kontrol eder; mektup üretim adedi sepet adediyle eşit tutulur. Boş sepette kargo 0. Kupon kaldırma ve hatalı kupon sonrası önceki durum korunur. Sepet değişince eski ödeme isteği anahtarı sıfırlanır.
- Fotoğraf taslağı mevcut kaydı günceller. Paketten çıkarma başka taslağın dosyasını silmez; sunucu kayıtlı taslağa bağlı fotoğrafın silinmesini reddeder. Mektup ürünü bağlantısı ve taslağı ürün kimliğini korur.
- Statik tarama: 28 müşteri sayfası, 1.500 iç bağlantı, 110 düğme, 34 form için hedef/işleyici kontrolü geçti. İç hash hedefleri kontrol edilir. 27 backend/güvenlik testi geçti; yeni testler sepet stok/sahiplik, bülten izni/tekil kayıt ve taslak fotoğraf bütünlüğünü kapsar.
- Canlı tarayıcıda keten araması 2 ürün döndürdü; yüksekten düşüğe sıralama doğru. Favoriye ekleme, favori sayfasında görme ve çıkarma doğrulandı; test favorisi kaldırıldı. 30x30/80 sayfa seçimi 720 TL hesapladı; isim önizlemesi, büyütme dialog’u, teslimat paneli, şifre göster/gizle ve Google düğmesi görüldü. Son ana sayfa görsel kontrolünde tarayıcı bağlantısı koptu; yeniden bağlantı kurulamadı, yeni ekran görüntüsü alınamadı. Canlı sipariş/ödeme oluşturulmadı.
- Canlı satış stok ve Shopier anahtarının hazır olmasına bağlıdır; bu kontroller bilerek aşılmadı. KVKK dış kaynak bağlantısı bu ortamdan doğrulanamadı; Ticaret Bakanlığı kaynak bağlantısı HTTP 200 döndü.
Son yayın: a901c69c-c310-40a5-9c43-e8d9e4f63164. Canlı HTML üzerinde de node scripts/audit-storefront.mjs --live ile 28 sayfa / 1.500 iç bağlantı / 110 düğme / 34 form taraması geçti. Son sürümde ortak header/footer, mağaza ve Cloudflare Access kontrolleri de başarılı.

## Cloudflare D1 ve tekrarsız R2 yedekleri — 29 Kasım 2026
- Mevcut mağaza/yönetim DB binding'leri aynı ani-defterim / 1c26fbd0-1aeb-4903-b490-a6288747f2e0 D1'e bağlı. Canlı sağlık kontrolü geçti; D1 Time Travel güncel bookmark döndürdü.
- ani-defterim-private-backups özel R2 bucket'ı oluşturuldu; r2.dev public erişimi kapalı. Ayrı ani-defterim-yedek Worker'ı, 0 */6 * * * UTC Cron ile yayında. Cloudflare API'den schedule okunarak doğrulandı; workers.dev ve preview URL'leri enabled=false / previews_enabled=false. HTTP fetch her zaman 404; müşteri/yönetim sitesine backup API'si eklenmedi.
- SHA-256 içerik adresli satır/şema/dosya nesneleri, benzersiz durum manifesti, koşullu yazma ve süreli iş kilidi. Aynı dosya içeriği farklı anahtarlarda da tek veri nesnesini paylaşır. Durum/kilit dosyaları güncellenir; yedek nesneleri üzerine yazılmaz. Eksik dosya veya başarısız iş son sağlam latest işaretçisini değiştirmez.
- İlk CANLI sonuç: 150 kayıt, 17 tablo, 1 R2 dosyası. Fingerprint: f697bb79a98b05175c501a3f30a5e3e6d3313e1f160e911279e8886adbedbfb8.
- Hemen sonraki CANLI kontrol: outcome=unchanged; newRows=0, newFiles=0, newSchemas=0, aynı fingerprint.
- Aynı snapshot izole bellek SQLite veritabanına geri yüklendi; tüm satırların hash karşılaştırması, integrity_check, foreign_key_check ve dosya SHA-256/boyut doğrulaması geçti. Sipariş kayıtları yüklenirken stok tetikleyicileri tekrar işletilmedi. Üretimde restore yapılmadı, özel veriler SQL dosyası olarak diske yazılmadı.
- Cloudflare REMOTE scheduled handler /__scheduled üzerinden test edildi: HTTP 200, 4.8 saniye, outcome=unchanged, newRows=0/newFiles=0/newSchemas=0. Özel R2 state/status.json dosyası aynı sonucu doğruladı. Test geliştirme sunucusu sonrasında durduruldu.
- 33/33 test geçti; yedeklemeye özgü 6 test değişmeyen veride tekrar yazmama, yalnız değişen satır, eski duruma dönüşte yeniden yazmama, dosya içerik dedup, bozuk/eksik nesne reddi, iş kilidi, geri yükleme/stok/Unicode ve eksik dosya geri getirmeyi kapsar. Son şema adı filtresi düzeltmesinden sonra 6 yedek testi tekrar geçti.
- İşletim/geri yükleme komutları README.md içine eklendi. Veri ve Worker secret'ları ayrı tutulur. Tüm benzersiz snapshot'lar otomatik silinmeden korunur; kapasite sınırları runbook'ta yazılıdır.

## Yönetim paneli genişletmesi — 29 Kasım 2026

45 test geçti. Gerçek SQLite şeması üzerinde İstanbul tarih sınırları, doğrulanmış satış hesapları, 100 kaydı aşan sipariş sayfalaması, müşteri veri kapsamı, stok sınırları/denetim kaydı, sipariş notları ve telemetri biriktirmesi doğrulandı. 13 ekran, gerçek sorgu sonuçlarıyla çalıştırıldı.

Canlıda Cloudflare Access oturumu ile genel bakış, ürün düzenleyicisi, yedek durumu ve gerçek trafik ölçümleri görüntülendi. 1440 px masaüstü ve 375 px dar ekran kontrolü yapıldı; dar ekranda yatay sayfa taşması yok. Ekran görüntüsü: docs/admin-dashboard-live.jpg.

Tüm 13 yönetim rotası ve yeni API/varlıklar oturumsuz istekleri Cloudflare girişine yönlendiriyor. 28 müşteri sayfasının ortak header/footer kontrolü geçti. Canlı D1 telemetry_daily tablosunda istek kayıtlarının oluştuğu doğrulandı; canlıya deneme siparişi/müşteri/stok eklenmedi.

Yönetim sürümü: 641523c8-243c-46ec-a62d-0e78e0ac7118. Mağaza telemetri sürümü: d82116e9-407c-404f-8ecb-b945e10f2c81.

## Atölye fiyat yönetimi — 29 Kasım 2026

49 test geçti. Tarife kaydı, kalıcılık, eşzamanlı sürüm çakışması, tutar doğrulaması, paket geçersiz kılmaları, tüm seçim ücretleri ve mevcut sipariş tutarlarının korunması test edildi. Yönetim artık 14 sayfa içerir.

Canlı admin oturumunda mevcut tutarlar değiştirilmeden fotoğraf ve mektup tarifeleri kaydedildi (sürüm 2); public products API aynı tarifeyi döndürüyor. Canlı tarayıcıda 34 adet 10x15 baskı 952 TL, Botanik kâğıtlı mektup 365 TL olarak doğrulandı. Ekran görüntüsü docs/admin-pricing-live.jpg.

Mağaza sürümü 340fbed7-cc54-4adf-80b2-dd51be11b7f3; yönetim sürümü 205dbaa5-8229-4a8f-902f-e48d2b3cd62b.

## Müşteri sayfalarında ölçülü boşluk düzenlemesi — 29 Kasım 2026

Ortak customer-spacing.css bütün 28 müşteri sayfasına tek kez bağlandı. Başlıklar, geniş tanıtım alanları, bölüm araları ve footer boşlukları ölçülü azaltıldı; form/kontrol ve baskı önizlemesi ölçüleri korunuyor. Ana sayfa masaüstü başlığı 50px yerine 44px, görsel alanı 390px yerine 345px. Mektup başlığı 40px yerine 35px ve başlık alanı 32px yerine 24px iç boşluk kullanıyor.

Canlı tarayıcıda masaüstü ana sayfa/mektup ve dar ekranda ürün listesi, fotoğraf baskısı, mektup, iletişim, giriş ve sepet kontrol edildi; yatay taşma görülmedi. Geçici görünüm boyutu geri alındı. Ortak header/footer ve bağlantı/form kontrolü geçti. Ekran görüntüsü docs/customer-spacing-live.jpg.

Mağaza sürümü: b5218169-2c53-4d67-838a-c4ec472dd13c.

## Ana sayfada ürün çeşitleri — 29 Kasım 2026

Yuvarlak alan 8 çeşide genişletildi: 10x15 baskı, sevdiklerine mektup, anı defteri, sticker, 7x10 mini baskı, 15x21 büyük baskı, Polaroid ve A3 poster. Fotoğraf bağlantılarındaki boyut/stil parametreleri mevcut seçeneklere göre doğrulanıp uygulanır; açılan bir taslak varsa taslağın seçimleri korunur.

Canlı tarayıcıda Polaroid bağlantısının 10x15 + Polaroid seçtiği, mini baskının 7x10 seçip 34 adet için 544 TL hesapladığı doğrulandı. Dar ekranda 8 öğe yatay kaydırılır, sayfa taşmaz. Ortak header/footer ve 28 sayfa bağlantı kontrolü geçti. Ekran görüntüsü docs/product-varieties-live.jpg. Sürüm b120cdab-e283-4815-8164-4b7ed0680f7d.

## Zeytin yeşili ve bordo tema — 29 Kasım 2026

28 müşteri sayfası #676e32 (zeytin yeşili) ve #5e1929 (bordo) paletine taşındı. Tailwind tema renkleri, ortak header/footer, butonlar, bağlantılar, kategori yuvarlakları, bilgi sayfaları, baskı ve mektup seçenekleri güncellendi. Gerçek ürün görselleri ve kâğıt/zarf/mühür kişiselleştirme renkleri korundu.

Beyaz yazıyla kontrast: zeytin 5.45:1, bordo 12.75:1. Canlı ana sayfa, ürün listesi, baskı, mektup, iletişim, giriş ve sepette tema doğrulandı; dar ekranda taşma yok. Ekran görüntüsü docs/olive-burgundy-theme-live.jpg. Sürüm 1d48a711-23a6-478f-8bc2-f529972602c4.
