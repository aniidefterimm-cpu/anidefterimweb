# CSV ile toplu ürün yükleme

Yönetim panelinde **Ürünler → Toplu yükle** seçeneğini kullanın. Önce CSV'yi, ardından CSV'de dosya adıyla belirttiğiniz fotoğrafları seçin. Kontrol tablosundaki hataları düzelttikten sonra **Ürünleri yükle** düğmesine basın.

## Dosyalar

- `urun-yukleme-sablonu.csv`: doldurulacak boş şablon.
- `urun-yukleme-ornek.csv`: iki örnek satır; kendi ürün bilgileriniz ve fotoğraflarınızla değiştirin.

Dosyayı UTF-8 CSV olarak kaydedin. Şablon noktalı virgülle ayrılır; virgül veya sekme ayracı da desteklenir. Başlıkları değiştirmeyin. Açıklama dışındaki alanlar zorunludur. Her satır yeni bir üründür; mevcut ürün kodları güncellenmez.

| Sütun | Değer |
|---|---|
| urun_kodu | Benzersiz ürün kodu; küçük harf, rakam ve tire. Örnek: `keten-defter-bej` |
| urun_adi | Ürün adı; en fazla 200 karakter |
| kategori | Kategori adı; en fazla 60 karakter. Yeni kategori ürünle birlikte oluşturulur. |
| urun_turu | `book`: anı defteri; `photo`: fotoğraf baskısı; `letter`: mektup; `general`: diğer ürünler |
| fiyat_tl | TL fiyatı; örnek `350,50` veya `350.50` |
| stok | 0–100.000 arasında tam sayı |
| yayinda | `0`: pasif; `1`: yayında. Örnek dosyadaki ürünler pasiftir. |
| aciklama | İsteğe bağlı açıklama; en fazla 5.000 karakter |
| gorseller | HTTPS görsel bağlantıları veya seçilecek dosya adları; birden fazla görseli `\|` ile ayırın. İlk görsel kapaktır. |

## Görseller

Bilgisayardaki dosyalar için hücreye `kapak.jpg|detay.jpg` yazın; yükleme ekranında bu iki dosyayı seçin. Dosya adlarını klasör yolu olmadan yazın. Fotoğraflar farklı klasörlerde olsa bile aynı dosya adına sahip iki farklı fotoğraf seçmeyin. Aynı fotoğrafı birden fazla üründe kullanabilirsiniz; mevcut yükleme oturumunda tek kez yüklenir.

Görsel bağlantıları için `https://gorsel-sunucunuz.com/kapak.jpg|https://gorsel-sunucunuz.com/detay.jpg` biçimini kullanın. Bağlantılar ürün galerisinde URL olarak kaydedilir; uzaktaki dosya sunucu tarafından indirilmez. Bağlantının doğrudan erişilebilir bir görsel olduğundan emin olun. Dosya adlarıyla bağlantılar aynı hücrede birlikte kullanılabilir.

Ürün başına en fazla 12 fotoğraf; JPG, PNG veya WebP; dosya başına en fazla 8 MB. Bir seferde en fazla 200 ürün ve en fazla 1 MB CSV yüklenir.

## Sonuçlar ve tekrar deneme

Her satırda Hazır, Yükleniyor, Eklendi veya hata açıklaması gösterilir. **Durdur** mevcut ürün işlemi bittikten sonra sonraki ürünlere geçilmesini durdurur. Tamamlanan ürünler korunur. **Başarısız ürünleri yeniden dene** yalnız tamamlanmamış satırları işler; aynı ürünün kaydı yanıt kaybında tekrar oluşturulmaz.

CSV içindeki ve katalogda zaten kullanılan ürün kodları kontrol edilir. Sunucu son kez doğrular; yükleme sırasında başka bir işlem aynı kodu kullanırsa satır hata verir ve mevcut ürün korunur. Fotoğraf ürünlerinin gerçek satış tutarı Fiyat yönetimi ekranındaki atölye tarifelerinden hesaplanır. Varyasyon ayrıntıları ürün düzenleme ekranından yönetilir.

## Canlı kurulum

Yönetim panelinde ürün silme ve toplu yükleme etkin. Yönetim sürümü: e6496def-0763-407d-8fd6-02b9270dc6ab. 0012_product_deletion.sql ve 0013_product_imports.sql canlı D1 üzerinde uygulandı. Öncesinde özel yedek alındı; yedek 27 tablo, 384 satır ve 17 dosyayla bellek içindeki ayrı veritabanında bütünlük ve yabancı anahtar kontrollerinden geçti. Mevcut 9 ürün korundu; canlı doğrulama sırasında ürün eklenmedi veya silinmedi.

116 test geçti; son dosya seçici düzenlemesinden sonra 11 yönetim arayüz testi tekrar geçti. CSV şablonu indirildi ve kaynak dosyayla birebir karşılaştırıldı. CSV/fotoğraf eşleşmesi ve mevcut kodların reddedilmesi canlı panelde yalnız önizleme ile doğrulandı. Yeni işlem uçları ve şablonlar yetkisiz erişimde Cloudflare Access girişine yönleniyor; müşteri alanında bulunmuyor.
