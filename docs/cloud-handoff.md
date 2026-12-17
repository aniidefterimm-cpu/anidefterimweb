# Codex Cloud devir notu — Anı Defterim

Bu dosya 17 Aralık 2026 tarihindeki yerel oturumdan devir içindir. Canlı ayarları
değiştirmeden önce güncel Git ve Cloudflare durumunu kontrol et; konuşmadaki eski
istekleri yeniden uygulama. Yeni kullanıcının verdiği görevi esas al.

## Kaynak ve çalışma düzeni

- Repo: https://github.com/aniidefterimm-cpu/anidefterimweb
- Canlı dal: `main`. Bu dala gönderim/birleştirme canlı yayını tetikler.
- Değişiklikler için `codex/` dalı ve varsayılan olarak taslak PR kullan.
- Yerel bilgisayar yolu Cloud ortamında yoktur:
  `C:/Users/Ahmet/OneDrive/Masaüstü/ani-defterim`.
- Yerel tarayıcı oturumları, dosyalar ve Wrangler oturum bilgileri Cloud'a otomatik
  taşınmaz. Anahtarları sohbete, repoya veya loglara yazma.

## Kurulum ve kontrol

`package.json` paket yöneticisi `pnpm@9.10.0` olarak sabitlenmiştir.

```sh
pnpm install --frozen-lockfile
pnpm run build:all
pnpm test
pnpm run dev
```

Yerel geliştirmede yalnız yerel/geçici veri kullan. `--remote` kullanma; üretim
veritabanına test verisi ekleme. Gerekli yerel değişken adlarını yapılandırma ve
kaynak koddan belirle; üretim secret değerlerini kopyalama.

Son doğrulamada temiz Linux Cloudflare checkout'unda 167 test geçti. CSV şablonları
BOM/CRLF içerir; `.gitattributes` içindeki `*.csv -text` kuralını koru.

## Kod haritası

- Müşteri Worker: `src/worker.mjs`, yapılandırma `wrangler.jsonc`.
- Yönetim Worker: `src/admin-worker.mjs`, yapılandırma `wrangler.admin.jsonc`.
- Yedek Worker: `src/backup-worker.mjs`, `wrangler.backup.jsonc`.
- Müşteri UI: `ui/` ve `src/` altındaki render/client/CSS modülleri.
- Derleme: `scripts/build.mjs`, `scripts/build-admin.mjs`.
- Üretilen klasörler: `dist/`, `dist-admin/`; kaynak yerine bunları düzenleme.
- Ödeme: `src/shopier-flow.mjs`, `src/shopier-checkout.mjs`.
- Fotoğraf: `src/photo-studio.mjs`, `src/photo-uploads.mjs`.
- Sepet: `src/cart-page.mjs`, `src/cart-context.mjs`.
- Sipariş/otomasyon: `src/order-lifecycle.mjs`, `src/order-emails.mjs`.
- Meta Purchase: `src/meta-purchase.mjs`, `docs/meta-purchase.md`.
- İlgili özelliklerin açıklamaları `docs/` altında; testler `tests/` altında.

## Cloudflare bağlantısı

- Ana site: https://aniidefterim.com — Worker `ani-defterim`.
- Yönetim: https://yonetim.aniidefterim.com — Worker `ani-defterim-yonetim`;
  Cloudflare Access ile korunur. Müşteri Worker'ına yönetim deploy etme.
- Mevcut D1 ve private R2 binding'lerini, runtime secret'larını ve Access
  korumasını koru. Migration dosyalarını üretimde topluca yeniden çalıştırma.
- Ana Worker Git bağlantısı doğrulandı: `main`, kök `/`,
  build `pnpm run build:all && pnpm test`,
  deploy `pnpm exec wrangler deploy --config wrangler.jsonc`, cache açık.
- Otomatik Preview build'leri ve URL'leri kapalı. Preview denemesinde ayrı Worker
  adı ile yapılandırma adı uyuşmadı; sürüm yüklemesini başarılı sanma.
- Yönetim Worker'ının Git bağlantısı bu oturumda kurulmadı/doğrulanmadı. Ayrı
  bağlanacaksa build `pnpm run build:admin && pnpm test`, deploy
  `pnpm exec wrangler deploy --config wrangler.admin.jsonc` kullanılır.
- Daha sonra konuşmada verilen iki Worker'lı ayar tablosu öneriydi; bunun
  dashboard'a uygulanmış olduğunu varsayma.
- Son üretim doğrulaması: ana sayfa, `/api/health`, `/api/products` HTTP 200;
  yönetim kökü Access girişine 302. Bu bir gerçek ödeme testi değildir.

## Cloud ortamından erişim sınırı

Kod değişikliği ve GitHub üzerinden otomatik yayın için repo erişimi yeterli
olabilir; Cloud ortamının GitHub yetkilerini ayrıca doğrula. Secret, DNS, D1/R2,
ödeme sağlayıcısı veya Cloudflare Access yönetimi gerekiyorsa ilgili servise ayrı
yetkili erişim gerekir. Yerelde açık oturum var diye Cloud'da erişim varmış gibi
davranma. API erişimi gerekiyorsa en az yetkili, ilgili kaynaklarla sınırlı token
ve ortamın güvenli secret mekanizmasını kullan; Cloudflare build token'ını okuma.

## Açık konu / doğrulanması gerekenler

Kullanıcı daha önce Shopier ödeme adresinde “Aradığınız sayfayı bulamadık veya bu
sayfa şu anda görüntülenemiyor” hatası bildirdi. Repo/Cloudflare bağlantısının
başarılı olması bu ödeme sorununun çözüldüğünü göstermez. Yeni görev ödeme
incelemesiyse güncel sipariş akışını, dinamik ürün durumunu, token yetkilerini ve
resmî Shopier belgelerini kontrol et; gerçek ödeme/iadeyi test diye gerçekleştirme.

Bu dosya tam sohbet dökümü değildir. Güncel fiyat, stok, kupon, sipariş ve içerik
değerlerini eski sohbetten üretme; yetkili güncel kaynaklardan kontrol et.
