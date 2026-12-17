---
name: "Anı Defterim — Editöryal Sıcak"
description: "Zeytin yeşili, sıcak krem zeminler ve zarif serif başlıklarla kurgulanmış editöryal e-ticaret tasarım sistemi."
---

## Overview

Bu alternatif tasarım sistemi, Anı Defterim'i temiz, okunaklı ve modern bir e-ticaret vitrini olarak konumlandırır. Kurumsal bordo ve zeytin yeşili vurguları, saf beyaz ve nötr açık gri yüzeyler üzerinde ürün fotoğraflarını öne çıkarır.

## Colors

Palet, Anı Defterim'in kurumsal bordo (`#5E1929`) ve kurumsal zeytin yeşili (`#676E32`) renklerini beyaz (`#FFFFFF`) ve modern web standardı nötr açık gri yüzeylerle (`#F8F9FA`, `#F3F4F6`) dengeler. Ana aksiyon butonları ve marka vurguları kurumsal bordo (`#5E1929`), duyuru ve kampanya şeritleri ise kurumsal zeytin yeşili (`#676E32`) ile sunulur.

```yaml
colors:
  primary: "#5E1929"
  on-primary: "#FFFFFF"
  primary-container: "#752236"
  on-primary-container: "#FFFFFF"
  secondary: "#676E32"
  on-secondary: "#FFFFFF"
  secondary-container: "#676E32"
  on-secondary-container: "#FFFFFF"
  tertiary: "#503C4E"
  on-tertiary: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  background: "#FFFFFF"
  on-background: "#18181B"
  surface: "#FFFFFF"
  on-surface: "#18181B"
  surface-variant: "#E5E7EB"
  on-surface-variant: "#4B5563"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F8F9FA"
  surface-container: "#F3F4F6"
  surface-container-high: "#E5E7EB"
  outline: "#6B7280"
  outline-variant: "#E5E7EB"
```

## Typography

Başlıklarda editöryal bir duruş sunan **Cormorant Garamond**, navigasyon, ürün adları, fiyatlar ve gövde metinlerinde yüksek okunaklı **Lato** kullanılır. Kampanya kodları için **Spline Sans Mono** tercih edilir.

```yaml
typography:
  display-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 36px
    fontWeight: 500
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Cormorant Garamond"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 19px
    letterSpacing: 0.3px
  title-md:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 17px
    letterSpacing: 0.3px
  body-lg:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Lato"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.5px
  label-md:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
```

## Layout & Spacing

1280px maksimum genişlikli ızgara; üstte tek satır sade navigasyon, tam genişlik hero banner, 5'li güven şeridi, 6'lı kategori kartları, 5'li çok satanlar ızgarası, yatay kampanya banner'ı ve 4'lü rehber şeridi ritmiyle ilerler.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 28px
  page-margin: 24px
```

## Elevation & Depth

Düz ve net katmanlar; ürün görselleri sıcak taş/krem zeminli kutular içinde, gereksiz gölge veya çerçeve kalabalığı olmadan sunulur.

## Shapes

Keskin ve zarif köşeler: butonlarda `4px`, kart ve bannerlarda `4px–8px`.

```yaml
rounded:
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Hafif ve sessiz geçişler (`150ms ease-out`).

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

* **Ton:** Sakin, özenli ve net Türkçe e-ticaret dili.
* **İkonlar:** İnce çizgili Material Symbols Outlined ikonları; emoji kullanılmaz.
