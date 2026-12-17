# Anı Defterim

## GitHub çalışma düzeni

Kaynak depo: https://github.com/aniidefterimm-cpu/anidefterimweb

`main` ilk aktarımın ve tamamlanmış değişikliklerin temelidir. Yeni işler için
`codex/` önekli ayrı dallar kullanılır. Değişiklikler build ve testlerden sonra
commit edilir. `main` dalına gelen push veya merge, Cloudflare'da müşteri sitesinin
build, test ve üretim dağıtımını başlatır. `codex/` dalları üretim dağıtımı yapmaz.
Bağlantı ve komutlar: [Cloudflare GitHub build ayarları](docs/cloudflare-github-builds.md).

Yerel çalışma verileri, yedekler, veritabanları, gizli ortam dosyaları ve
operasyon ekran görüntüleri Git'e alınmaz. Worker secret değerleri Cloudflare'da
kalır. Depodaki Wrangler dosyaları bağlantı tanımlarını içerir; secret değerlerini içermez.

```powershell
git switch main
git pull --ff-only
git switch -c codex/yeni-degisiklik
pnpm run build:all
pnpm test
```

UI ekranlarından üretilen müşteri sitesi ve ayrı Cloudflare Access korumalı yönetim uygulaması.

| | Müşteri sitesi | Yönetim |
|---|---|---|
| Adres | https://aniidefterim.com | https://yonetim.aniidefterim.com |
| Worker | ani-defterim | ani-defterim-yonetim |
| Kaynak | src/worker.mjs, src/client.mjs | src/admin-worker.mjs, src/admin-client.mjs |
| Build | dist/ | dist-admin/ |
| Yapılandırma | wrangler.jsonc | wrangler.admin.jsonc |
| Giriş | E-posta/şifre veya Google | Yalnız Cloudflare hesabı / Access |

Müşteri sitesinde yönetim sayfaları, bağlantıları, yönetim JavaScript'i ve yönetim API işlemleri bulunmaz. Eski /admin, /api/admin/* ve /pages/admin* adresleri 404 döner. Müşteri oturumu yönetim kimlik doğrulaması olarak kabul edilmez.

## Cloudflare Access

Yönetim Worker'ının tüm trafiği Worker düzeyindeki Cloudflare account members politikasıyla korunur. Oturum süresi 1 saattir. Worker her sayfa/API/dosya isteğinde Access JWT imzasını, issuer, uygulama AUD, süre ve ADMIN_EMAILS listesini ayrıca doğrular. Eksik yapılandırma erişimi kapatır.

- Uygulama ID: 2f236a0c-6c14-4588-b35a-141e4bf0d4d1.
- Tenant: https://tiny-hall-5f9b.cloudflareaccess.com.
- Yönetim çıkışı: /cdn-cgi/access/logout.
- Uygulama içinde yönetici şifresi veya yönetici giriş API'si yoktur. Eski yönetici şifresi bu panel için geçersizdir.
- İki Worker'da workers.dev ve preview URL'leri kapalıdır.
- Yönetim yanıtları private/no-store, noindex, frame engelleme ve HTTPS koruması taşır.
- Cloudflare kontrol düzlemindeki Access kuralı Wrangler dağıtımıyla kaldırılmaz.

## Çalıştırma ve dağıtım

```powershell
pnpm install
pnpm run build:all
pnpm test
pnpm exec wrangler d1 migrations apply DB --local
pnpm run dev
```

Müşteri dağıtımı:

```powershell
pnpm run build
# Canlı migration geçmişini önce kontrol edin; eksik takip kayıtları nedeniyle
# toplu migration apply yerine yalnız incelenmiş yeni migration'ı uygulayın.
pnpm exec wrangler deploy
```

Yönetim dağıtımı: `pnpm run deploy:admin`.

Yönetim yerelde de doğru imzalı Access JWT olmadan kapalıdır. Production korumasını geliştirme için kaldırmayın. Anonim canlı kontroller: `node scripts/verify-live.mjs`.

## Veri ve ödeme

UI kaynakları ui/ içinde korunur. Başlangıç fiyatları UI ürün listesinden alınır; gerçek stok yönetim panelinden girilir. Build mevcut stok ve fiyatları değiştirmez.

D1 ve özel R2 iki Worker'da bağlıdır. Müşteriler yalnız kendi fotoğraflarını okuyabilir; yönetim baskı dosyalarını yalnız Access doğrulamasından sonra okuyabilir.

Shopier sipariş/ödeme altyapısı 8 Aralık 2026 tarihinde yeniden hazırlandı. **Kullanıcının eksik products:read yetkisine rağmen açma talimatıyla SHOPIER_ENABLED=1; müşteri ödeme düğmesi aktiftir.** Bu yetki eksikliği belirsiz ürün oluşturma sonuçlarının uzlaştırılmasını ve otomatik ürün kapatmayı engelleyebilir. SHOPIER_TOKEN yalnız Cloudflare secret deposundadır. Backend fiyatlandırma, özel R2 orijinal dosyaları, siparişe özel fiziksel ürün, imzalı webhook ve API doğrulaması, tekrarsız stok rezervasyonu ve iade uygulanmıştır. Gerçek tahsilat testi henüz yapılmadı. Kurulum ve doğrulamalar: [Shopier akış raporu](docs/shopier-payment-flow.md).

## Google müşteri girişi

Mail Kulüp, bir aylık fiziksel mektup için 500 TL ve ücretsiz kargoyla doğrudan ürün bağlantısı üzerinden satılır; site sepeti kullanılmaz. Otomatik yenileme yoktur. [Satış kurulumu ve doğrulama](docs/mail-club-direct-sale.md).

Misafir sepeti e-posta girişi, kayıt veya Google girişi tamamlanırken hesaba bağlanır. Mevcut hesap sepetleri satır kimlikleri korunarak birleştirilir; farklı kişiselleştirmeler ayrı kalır. Fotoğrafların ve taslakların sahipliği de güvenli biçimde aktarılır. Oturum açıkken sepet çerezi kaybolsa bile hesap sepeti geri bulunur. Başka müşteriye bağlı sepet sahiplenilmez; geçmiş siparişlerin anlık görüntüleri korunur. İlgili kaynak `src/cart-context.mjs` dosyasıdır.

Mevcut ani-defterim-515612 projesindeki Anı Defterim Web istemcisi kullanılır. Google düğmesi müşteri giriş/kayıt sayfalarındadır. ID token imzası, issuer/audience/expiry/nonce ve e-posta doğrulanır. Nonce tarayıcıya bağlı, 10 dakikalık ve tek kullanımlıdır. Google müşteri girişi yönetim erişimi vermez. Google erişim/yenileme token'ı saklanmaz.

E-posta/SMS gönderim sağlayıcısı ve işletmeye ait satış/teslimat/iade metinleri henüz tamamlanmamıştır.

Kaynaklar: [Cloudflare Worker Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/), [Access JWT doğrulaması](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/).

## Bilgi sayfaları

19 bilgi sayfasının içerikleri ve ortak header/footer bileşenleri `src/info-pages.mjs`, adresleri `src/info-routes.mjs`, stilleri `src/info.css` içindedir. Üretim `scripts/build.mjs` ile yapılır. E-posta, telefon ve tahmini kargo süresi `store` nesnesinde tutulur. KVKK ve satış sayfalarında ticari unvan/açık adres bilgisi henüz tamamlanmamıştır.

Ürün fotoğrafları yönetim panelinde **Ürün ve stok → Düzenle → Ürün fotoğrafı** alanından dosya seçerek veya sürükleyerek yüklenir. Desteklenen türler JPG, PNG, WebP; sınır 8 MB. Önizleme sonrası **Değişiklikleri kaydet** ile yayınlanır. Stok 0 ise ürün satın alınamaz. Yükleme API’si Cloudflare Access arkasındadır; müşteri alanında yalnız yayındaki ürünlerin görselleri okunabilir.

Fotoğraf baskı stüdyosu ölçü, yüzey, stil ve ton seçimlerini kartlarla sunar. Mat/parlak ve kenarlıksız/beyaz kenarlı/Polaroid tercihleri baskı iş emrine taşınır. Polaroid notu yalnız Polaroid seçiliyken uygulanır; önizleme temsilidir ve merkezden kadraj gösterir. Seçenekler mevcut paket fiyatını kullanır; ayrıca bir fiyat farkı tanımlanmamıştır.

Müşteri sayfalarının ortak header kaynağı src/store-header.html; ortak footer src/info-pages.mjs içindeki sharedFooter fonksiyonudur. Derleme, ana sayfa dahil tüm müşteri sayfalarına bunları uygular. Ortak görünüm kuralları src/store-chrome.css içindedir. Tüm sayfaların aynı bileşenleri kullandığını kontrol etmek için node scripts/verify-store-chrome.mjs, canlı kontrol için aynı komuta --live ekleyin.

Mektup Atölyesi kaynakları src/letter-workshop.mjs, src/letter-workshop.js ve src/letter-workshop.css dosyalarındadır. Taslaklar POST /api/drafts ile oluşturulur; aynı taslak draft_id ile yalnız sahibi tarafından güncellenir. Önizleme ve sipariş aynı kişiselleştirme alanlarını kullanır. Sekme içi otomatik kayıt sessionStorage üzerinden yapılır; kalıcı devam için kullanıcı Taslağı hesabıma kaydet düğmesini kullanır. Sipariş alabilmek için yönetimde mektup setine gerçek stok girilmelidir.

Ana sayfa/katalog/ürün ve giriş-kayıt şablonları src/storefront.mjs; canlı katalog ve ürün davranışları src/storefront-client.js; stiller src/storefront.css dosyalarındadır. Kaynak ui/ dizini tasarım referansı olarak tutulur; örnek ana sayfa/ürün içerikleri canlı çıktılarda kullanılmaz. node scripts/audit-storefront.mjs tüm müşteri sayfalarının bağlantı, düğme ve form hedeflerini ve kaldırılan örnek iddiaları kontrol eder.

## Cloudflare D1 ve tekrarsız yedekleme

Mağaza ve yönetim Worker'ları aynı `ani-defterim` D1 veritabanını kullanır. Cloudflare D1 Time Travel kullanılabilir; güncel geri dönüş noktası `wrangler d1 time-travel info ani-defterim` ile okunur. Saklama süresi Cloudflare planına bağlıdır.

`wrangler.backup.jsonc` ayrı `ani-defterim-yedek` Worker'ını tanımlar. Cron `0 */6 * * *` UTC'dir: Türkiye saatiyle 03.00, 09.00, 15.00 ve 21.00. Yedek deposu `ani-defterim-private-backups` R2 bucket'ıdır. R2 public erişimi, Worker workers.dev ve önizleme URL'leri kapalıdır; Worker HTTP üzerinden her isteğe 404 döndürür. Mağaza veya yönetim arayüzüne yedek API'si eklenmedi.

Yedekler SHA-256 içerik adreslidir: tablo kayıtları, şema ve dosya gövdeleri yalnız bir kez yazılır. İçeriği aynı iki dosya tek veri nesnesini paylaşır. Değişmeyen bir veri durumunda yeni snapshot oluşturulmaz; kontrol durum kaydı güncellenir. `state/latest.json` yalnız tüm parçalar tamamlandıktan sonra güncellenir. Eşzamanlı işler süreli kilitle engellenir; hata durumunda son tamamlanmış yedek korunur. Unique snapshot'lar otomatik silinmez.

Komutlar, mevcut Wrangler hesabının yetkisiyle ve dışarıya açık HTTP ucu olmadan çalışır:

- `node scripts/backup.mjs status`: son kontrol sonucu.
- `node scripts/backup.mjs run --twice --verify`: canlı veriyi al, tekrarda yinelenmediğini kontrol et, izole bellekte SQLite geri yüklemesini ve dosya özetlerini doğrula.
- `node scripts/backup.mjs verify --snapshot HASH`: belirli bir snapshot'ı doğrula; `--snapshot` verilmezse son tamamlanmış yedek kullanılır.
- `node scripts/backup.mjs restore-sql --snapshot HASH --output DOSYA`: SQL'i doğrulayıp belirtilen yeni dosyaya çıkarır. Dosya kişisel veri içerir; güvenli bir konum kullanın. Mevcut dosyanın üzerine yazılmaz. SQL yalnız YENİ/BOŞ bir veritabanına aktarılmalıdır. `wrangler d1 create` ile ayrı D1 oluşturup `wrangler d1 execute YENI_VERITABANI --remote --file=DOSYA` ile aktarılabilir.
- `node scripts/backup.mjs restore-missing-files --snapshot HASH`: dosyaları orijinal anahtarlarına yalnız eksikler için geri getirir; mevcut dosyaların üzerine yazmaz.
- `wrangler deploy --config wrangler.backup.jsonc`: yedekleme Worker'ını yayımlar.

Geri yükleme SQL'i geçmiş siparişleri ekledikten sonra stok tetikleyicilerini oluşturur; böylece stok ikinci kez düşmez. Yedek şema/kayıt/dosya içerikleri ve ilişkiler doğrulanır. Worker secret'ları D1 yedeğinin parçası değildir; mevcut Cloudflare secret deposunda yönetilir. Kurulum sırasında üretim veritabanına geri yükleme yapılmadı.

Mevcut koruma sınırları: toplam 50.000 kayıt, 32 MB JSON veritabanı verisi ve dosya başına 32 MB. Bir sınır aşılırsa işlem başarısız durumunu kaydeder ve son sağlam snapshot'ı korur. Sınırlar büyümeden önce akışlı/paginalı yedeklemeye geçilmelidir. Hata ve kontrol durumu özel R2 `state/status.json` dosyasında, çalışma hataları Cloudflare Worker günlüklerindedir.

## Yönetim çalışma alanı

Yönetim, yonetim.aniidefterim.com üzerinde Cloudflare Access ve Worker JWT doğrulamasıyla korunur. 13 ekran: genel bakış, siparişler, üretim/baskı, kargo, ürünler, stok, kategoriler, müşteriler, bülten/kuponlar, satış raporları, telemetri, sistem/yedekler ve işlem geçmişi.

- Tarihli raporlar Türkiye saatinde sipariş oluşturma tarihine göre hesaplanır; satış tutarı yalnızca ödemesi doğrulanmış aşamaları kapsar. Komisyon, maliyet, iade ve vergi kayıtları bulunmadığından bu değerler veya net kâr üretilmez.
- Sipariş araması tüm kayıtlar üzerinde çalışır ve sayfalanır. İş emri dosyaları, iç ekip notları, durum geçişleri, kargo takip numarası ve tek iş emri yazdırma desteklenir.
- Stok hareketi gerekçe ve yetkiliyle denetim kaydına yazılır. Müşteri listeleri şifre/oturum anahtarı içermez. CSV indirmelerinin kapsamı düğmede belirtilir. Bülten ekranı gönderim yapmaz.
- telemetry_daily, devreye alma anından itibaren desteklenen mağaza/API yollarında günlük istek, 4xx/5xx ve Worker süre toplamını kaydeder. Tekil ziyaretçi, IP, çerez, sorgu metni veya dosya içeriği kaydedilmez; dosya kimlikleri uç şablonuna çevrilir.
- Sistem ekranı canlı D1 sorgusunu, müşteri dosya boyut toplamını, aktif oturum sayısını ve özel R2 yedek alanındaki gerçek state/status.json sonucunu okur. Panelde üretim verisinin üzerine geri yükleme düğmesi yoktur.
- Yeni şema: migrations/0006_management_metrics.sql. Yönetim Worker'ı BACKUPS bağlamasıyla özel yedek durumunu okur. API anahtarı/Shopier bağlantı formu eklenmedi.

## Atölye fiyat yönetimi

Mağaza görünümü ve kargo `/magaza-ayarlar` ekranından yönetilir. `settings.storefront` sürümlü kaydı standart kargo ücretini (başlangıç: 129 TL), indirim sonrası ücretsiz kargo eşiğini (başlangıç: 1.000 TL ve üzeri), üst duyuru şeridini ve ana sayfa bannerını tutar. Duyurular metin, bağlantı, kopyalama düğmesi veya otomatik kargo bilgisi olabilir; sol/sağ konum, sıra ve mobil görünürlük seçilir. Banner metin, bağlantı, yüklenmiş/uzak görsel, renk, hizalama, masaüstü/mobil yükseklik ve genişlik ayarlarını destekler. Ayrıntılar: [mağaza ayarları](docs/store-settings.md).

Cloudflare korumalı /fiyatlar ekranı fotoğraf ve mektup tarifelerini düzenler. settings.workshop_pricing kaydı, tam doğrulanan TL/kuruş değerlerini, sürümü ve son güncelleme bilgisini tutar. Eşzamanlı eski sürüm kaydı 409 ile reddedilir; başarılı değişiklik audit_log kaydı oluşturur.

Fotoğraf: boyut başına birim ücret, yüzey/kenarlık/ton/not ek ücretleri ve boyut başına 15/34/50/100 paket fiyatı. Boş paket fiyatı birim × adet hesabıdır; seçenek ücretleri adetle çarpılır. Mektup: kâğıt/yazı/yazı boyutu/zarf/mühür/balmumu ve ek ürün ücretleri set başına uygulanır. Temel mektup fiyatı, aynı ekrandaki ürün düzenleyicisinden yönetilir.

src/workshop-pricing.mjs tarayıcı ve sunucunun ortak hesaplama kaynağıdır. Public products/cart API yalnızca uygulanabilir fiyat tarifesini döndürür; yönetim yazma uçları müşteri alanında bulunmaz. Mevcut sepetler güncel tarifeyle hesaplanır, oluşturulmuş sipariş tutarları değiştirilmez. Ödeme toplamı son sepet ekranından farklıysa yeniden kontrol istenir.
