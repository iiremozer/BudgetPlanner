# App Store'a çıkış

Kodla ilgili hazırlık bitti. Bu dosya, yalnızca senin yapabileceğin
adımları ve App Store Connect'teki soruların cevaplarını tutuyor.

## Uygulamada hazır olanlar

- **Canlı mod koruması.** Canlı mod açıkken Release derlemesi hata verip
  durur (Xcode'da "Block live mode in Release" adımı). Mağazaya yanlışlıkla
  siteyi okuyan bir uygulama gidemez.
- **Tek komutla arşiv:** `npm run release:ios`. Testleri koşar, canlı modu
  kapatır, derler, arşivler, sonra canlı modu eski haline döndürür.
  Sürüm `package.json`'dan (şu an 1.0.0), derleme numarası tarih-saatten gelir.
- **Yalnızca iPhone, yalnızca dikey.** iPad ekran görüntüsü gerekmez.
- **Açılış ekranı:** krem zemin üzerinde ikon (koyu temada koyu zemin).
  Uygulama ilk ekranını çizince kalkar; arada siyah ekran yok.
- **Gizlilik bildirimi** (`PrivacyInfo.xcprivacy`): izleme yok; tek veri
  paylaşılan hedefler; UserDefaults kullanım sebebi CA92.1.
- **Şifreleme beyanı:** `ITSAppUsesNonExemptEncryption = NO`. Her yüklemede
  soru sorulmaz.
- **Gizlilik politikası:** https://iiremozer.github.io/BudgetPlanner/privacy.html
  (Ayarlar'ın en altında da bağlantısı var).

## Senin yapacakların

1. **Apple Developer Program'a katıl** — yıllık $99,
   https://developer.apple.com/programs/enroll/ . Ücretsiz hesap mağazaya
   yükleyemez (7 günde bir yenileme derdi de bununla biter).
2. **Bundle ID'ye son kez bak:** `app.oursavingsbook.mobile`. İlk yüklemeden
   sonra değişmez.
3. **Xcode → App target → Signing & Capabilities → Team:** ücretli hesabın
   takımını seç.
4. **App Store Connect → Apps → +** → New App: platform iOS, ad
   "Savings Book" (alınmışsa "Our Savings Book"), dil English (U.K.),
   bundle ID yukarıdaki, SKU ör. `savingsbook-ios`.
5. `npm run release:ios` → Organizer açılır → **Distribute App** →
   App Store Connect → Upload.
6. Yükleme işlenince (10–30 dk) **TestFlight**'ta kendine ve Batu'ya dene.
7. Sayfayı doldur (aşağıda), **Submit for Review**.

## App Store Connect cevapları

**App Privacy → Data collection:** "Yes, we collect data"
- Veri türü: **User Content → Other User Content**
- Kullanım: **App Functionality**
- Kimliğe bağlı mı: **No**
- İzleme için mi: **No**

(Paylaşılan hedefin adı, ona yazılan kayıtlar ve Ayarlar'da yazılan isim
Supabase'e gidiyor; hesap ya da cihaz kimliği yok.)

**Age rating:** her soruya "None" → 4+.
**Category:** Finance (ikincil: Lifestyle).
**Content rights:** üçüncü taraf içerik yok.
**Export compliance:** zaten Info.plist'te cevaplandı.

**Review notes** (inceleme ekibine; giriş gerektirmediğini söylemek işi hızlandırır):

> No account or login is needed. Tap a preset such as Coffee and Save to log a
> win. Goals tab: create a goal; sharing a goal generates a code another phone
> can join. All data stays on the device unless a goal is shared.

## Sayfa metni (taslak)

- **Subtitle (30):** Log the money you didn't spend
- **Promotional text:** Skipped a coffee? Log it. Watch the jar fill, keep your
  streak, and save for something together.
- **Keywords (100):** savings,save money,no spend,streak,habit,budget,couple,goal,jar,frugal
- **Description:**

> Savings Book is not an expense tracker. It's a book of the money you *didn't*
> spend. Skipped a takeaway? +£12. Made coffee at home? +£4. Every win goes
> into a jar for something you want.
>
> • One-tap wins for coffee, takeaway, taxis and more
> • Goals with a plan — see if you're ahead or behind
> • Streaks with freezes, so one busy day doesn't undo a month
> • Habits: "no coffee on weekdays", ticked off in one tap
> • Monthly summaries of what you saved and where
> • Share a goal with your partner and save for it together
> • No account, no ads, no tracking. Your book stays on your phone.

## Ekran görüntüleri

Gerekli boyut: **6.9"** — 1320 × 2868 (iPhone 16/17 Pro Max simülatörü).
Bu tek boyut yeterli; küçük ekranlar ondan türetilir. 3–5 tane:

1. Save sekmesi — toplam ve seri
2. Hedefler — dolan kavanoz
3. Seri — dondurma ve eşik çubuğu
4. Aylık özet
5. Together — ortak hedef akışı

Simülatörde: `xcrun simctl io booted screenshot ekran.png`

## Sonraki sürümler

`package.json`'daki `version`'ı artır (1.0.1, 1.1.0…), `npm run release:ios`,
Organizer → Distribute. Derleme numarası kendiliğinden artar.

## Android

Henüz eklenmedi. `npx cap add android` ile başlar; Play Console hesabı
tek seferlik $25. iOS çıktıktan sonra ayrı bir iş.
