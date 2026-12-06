# خانقاہ دارالفلاح — چاکلیٹ براؤن + گولڈ اسلامی برانڈ کٹ
**Khanqah Darul Falah — Chocolate Brown & Gold Islamic Brand Kit**

یہ برانڈ کٹ خانقاہ دارالفلاح ایپ کے لیے شاہی لکڑی، روایتی محرابی خطاطی اور خالص سونے کے حسین امتزاج پر مبنی **چاکلیٹ براؤن و گولڈ اسلامی برانڈ کٹ** ہے — جو موجودہ ایپ کے ڈیزائن، صفحات، لے آؤٹ، بٹنوں، فیچرز اور فعالیت میں کسی تبدیلی کے بغیر محفوظ کی گئی ہے۔

---

## 1. برانڈ شناخت (Brand Identity)
- **اردو نام:** خانقاہ دارالفلاح
- **عربی نام:** خانقاہ دار الفلاح
- **انگریزی نام:** Khanqah Darul Falah
- **نسبت و سرپرستی:** شیخ الحدیث حضرت مولانا پیر محمد جمشید نقشبندی مجددی دامت برکاتہم
- **بصری تاثر (Visual Direction):** گہرا چاکلیٹ براؤن (`#2C1A12`) اور شاہی موکا (`#43281C`) کا پروقار امتزاج، شاہی گولڈ (`#D4AF37`) و ہلکا گولڈ (`#E8C76A`) کے منقش حاشیے، اور گرم کریم (`#F8F0E3`) کا مطالعہ دوست صفحہ۔

---

## 2. چاکلیٹ براؤن + گولڈ کلر پیلیٹ و اصول (Color Palette & Rules)

| اردو نام | Token | Hex | CSS Variable | بنیادی کردار |
| :--- | :--- | :--- | :--- | :--- |
| **گہرا چاکلیٹ براؤن (Deep Chocolate)** | `deepChocolate` | `#2C1A12` | `--kdf-brand-deep-chocolate` | مرکزی گہرا پس منظر اور کریم پر مضبوط تحریر |
| **شاہی موکا براؤن (Royal Mocha)** | `royalMocha` | `#43281C` | `--kdf-brand-royal-mocha` | کارڈ سطحیں، ہیڈرز اور ثانوی پینلز |
| **شاہی گولڈ (Royal Gold)** | `royalGold` | `#D4AF37` | `--kdf-brand-royal-gold` | مرکزی سنہری بارڈرز، لوگو بیزل اور عنوانات |
| **ہلکا گولڈ (Light Gold)** | `lightGold` | `#E8C76A` | `--kdf-brand-light-gold` | اوپری چمک، ہوور جھلک اور آئیکن روشنیاں |
| **گرم کریم (Warm Cream)** | `warmCream` | `#F8F0E3` | `--kdf-brand-warm-cream` | مطالعہ دوست کاغذی پس منظر اور براؤن پر صاف متن |

### رنگوں کے استعمال کے اصول
1. **60 / 25 / 15 توازن:** `60%` بنیاد (`#2C1A12` یا `#F8F0E3`)، `25%` موکا و شاہی گولڈ فریمز (`#43281C`, `#D4AF37`)، اور `15%` ہلکا گولڈ نقوش (`#E8C76A`)۔
2. **چاکلیٹ براؤن / موکا پر:** عام تحریر **گرم کریم (`#F8F0E3`)** میں اور سرخی/بارڈرز **شاہی گولڈ (`#D4AF37`)** و **ہلکا گولڈ (`#E8C76A`)** میں رکھیں۔
3. **گرم کریم (`#F8F0E3`) پر:** تحریر **گہرے چاکلیٹ براؤن (`#2C1A12`)** میں اور فریمز **شاہی گولڈ (`#D4AF37`)** میں استعمال کریں۔
4. **ٹھوس گولڈ بٹن یا بیجز پر:** تحریر ہمیشہ **گہرے چاکلیٹ براؤن (`#2C1A12`)** میں رکھیں تاکہ ہر اسکرین پر مکمل وضاحت رہے۔

---

## 3. اردو، عربی اور انگریزی فونٹس کا معیار (Typography Standards)

| زبان | CSS کلاس | فونٹ اسٹیک | سطر کا فاصلہ | اصول و سمت |
| :--- | :--- | :--- | :--- | :--- |
| **اردو (Urdu)** | `.kdf-font-urdu` | `'Tajawal', 'Noto Sans Arabic', 'Noto Nastaliq Urdu', system-ui, sans-serif` | `1.4` (سرخی) / `1.75` (متن) | `dir="rtl"`, `letter-spacing: normal` |
| **عربی (Arabic)** | `.kdf-font-arabic` | `'Noto Sans Arabic', 'Amiri', 'Tajawal', serif` | `1.5` (سرخی) / `1.9` (آیات/ادعیہ) | `dir="rtl"`, اعراب کی مکمل گنجائش |
| **انگریزی (English)** | `.kdf-font-english` | `'Plus Jakarta Sans', 'Tajawal', system-ui, sans-serif` | `1.2` (سرخی) / `1.6` (متن) | `dir="ltr"`, `-0.01em` tracking (`Cinzel` اختیاری) |
| **اوقات و اعداد** | `.kdf-tabular-numerals` | فعال فونٹ کے مطابق | `1.25` | `tabular-nums` + `dir="ltr"` |

---

## 4. لوگو اسٹائل اور آئیکنز کے اصول (Logo Style & Iconography)

### لوگو اسٹائل (Chocolate + Gold Logo Style)
- **اصل فائلیں (`public/`):** `kdf-logo-v4.webp`، `kdf-icon-512-v4.png`، `kdf-icon-192-v4.png`، اور شیخ صاحب کا خطاطی بینر `sheikh-glass-banner.webp`۔
- **سنہری بیزل فریم (`.kdf-brand-chocolate-logo-frame`):** `#E8C76A → #D4AF37 → #9E781F` فریم کے اندر **گہرا چاکلیٹ براؤن (`#2C1A12`)** یا **گرم کریم (`#F8F0E3`)** پس منظر۔
- **سائز و خالی جگہ:** ہیڈر میں کم از کم `24px`، مینیو میں `40px`، اور اطراف میں کم از کم `20%` خالی جگہ برقرار رکھیں۔

### آئیکنز (Iconography)
- **UI آئیکنز (`lucide-react`):** یکساں اسٹروک موٹائی `1.85`؛ چاکلیٹ براؤن (`#2C1A12`) پر **شاہی/ہلکا گولڈ (`#D4AF37` / `#E8C76A`)**، اور گرم کریم پر **گہرا چاکلیٹ براؤن (`#2C1A12`)**۔
- **میڈلین آئیکن بیج (`.kdf-brand-chocolate-icon-badge`):** چاکلیٹ براؤن پس منظر پر `#D4AF37` بارڈر اور `#E8C76A` آئیکن۔
- **تھری ڈی فولڈر آئیکنز (`FolderArtworkIcons.tsx`):** اصل انداز اور منفرد SVG آئی ڈیز کے ساتھ محفوظ ہیں۔

---

## 5. محفوظ برانڈ کٹ کا استعمال (Code Reference)
- **CSS ٹوکنز و کلاسز (`src/index.css`):** `--kdf-brand-deep-chocolate`, `--kdf-brand-royal-mocha`, `--kdf-brand-royal-gold`, `--kdf-brand-light-gold`, `--kdf-brand-warm-cream` اور `.kdf-brand-chocolate-surface`, `.kdf-brand-mocha-surface`, `.kdf-brand-cream-surface`, `.kdf-brand-mihrab-panel`, `.kdf-brand-luxury-btn`۔
- **TypeScript و React ماڈیول (`src/brand/`):** `KDF_BRAND_COLORS`, `KDF_CHOCOLATE_GOLD_COLOR_RULES`, `KDF_BRAND_TYPOGRAPHY`, `KDF_ICON_AND_LOGO_GUIDELINES`, `BrandEmblem`, `BrandChocolateIconBadge`, `BrandGeometricDivider`, `BrandArchitecturalCard`۔
