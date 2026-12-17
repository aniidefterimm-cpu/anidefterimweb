# Cloudflare GitHub build ayarları

Kaynak depo: `aniidefterimm-cpu/anidefterimweb`.

## Müşteri sitesi

| Ayar | Değer |
| --- | --- |
| Worker | `ani-defterim` |
| Üretim dalı | `main` |
| Kök dizin | `/` |
| Build komutu | `pnpm run build:all && pnpm test` |
| Deploy komutu | `pnpm exec wrangler deploy --config wrangler.jsonc` |
| Paket yöneticisi | `pnpm@9.10.0` (`package.json` içinde sabit) |
| Bağımlılık kurulumu | `pnpm install --frozen-lockfile` |
| Build cache | Açık |

Build komutu hem müşteri hem yönetim dosyalarını oluşturur; deploy komutu yalnız
müşteri Worker'ını yayımlar. Testler yerel/geçici veritabanları kullanır.
Üretim veritabanı migration'ları otomatik çalıştırılmaz.

## Geliştirme ve yönetim

`codex/` dalları üzerinde çalışılır. Tamamlanan değişiklikler `main` dalına
birleştirilince müşteri sitesinin üretim build'i başlar. Otomatik Preview
build'leri ve Preview URL'leri kapalıdır; geliştirme dalları canlıya yayımlanmaz.
Cloudflare'ın ayrı Preview Worker adı mevcut `wrangler.jsonc` adıyla uyuşmadığı
için `versions upload` bu Preview akışında kullanılamaz. Ayrı önizleme ortamı
kurulmadan Preview build'leri açılmamalıdır.

Yönetim paneli `ani-defterim-yonetim` isimli ayrı Worker'dır. Bu Worker için bir
Git bağlantısı kurulacaksa deploy komutu mutlaka
`pnpm exec wrangler deploy --config wrangler.admin.jsonc` olmalıdır. Müşteri
Worker'ına yönetim yapılandırması uygulanmaz.

## Gizli değerler ve veri

Ödeme, e-posta ve Meta anahtarları Worker runtime secret deposunda kalır;
repo veya build değişkenlerine kopyalanmaz. Mevcut D1, özel R2 ve Cloudflare
Access bağlantıları Wrangler yapılandırmalarıyla korunur.

İlk başarısız build'deki `packages field missing or empty` hatası,
`pnpm-workspace.yaml` dosyasına kök paket (`.`) eklenerek giderildi. Ayrıca
boş build komutu yerine build ve test adımları tanımlandı.
