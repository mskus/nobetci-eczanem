# Nöbetçi Eczanem — Google Play & Reklam Servisleri (AdMob) Yayınlama Rehberi

Bu rehber, **Nöbetçi Eczanem** (`life.nobetcieczane.app`, `v1.3.0` / `versionCode: 4`) uygulamasını **Google AdMob + UMP (GDPR/KVKK) onay sistemi**, uzaktan yönetilebilir reklam yapılandırması ve **15 dilde 135 stüdyo görseli** ile Google Play Console'da politika ihlali olmadan yayınlamanız için hazırlanmıştır.

---

## 1. Uygulama Teknik Özellikleri (Google Play Şartlarına Tam Uyumlu)

| Özellik | Değer |
| :--- | :--- |
| **Package Name (Application ID)** | `life.nobetcieczane.app` |
| **Sürüm** | `v1.3.0` (`versionCode: 4`) |
| **Min SDK** | API 24 (Android 7.0+) |
| **Target SDK & Compile SDK** | **API 36 (Android 16)** (Google Play API 35+ zorunluluğunu aşar) |
| **Yayın Formatı** | İmzalı **AAB** (`app-release.aab`) + test için **APK** (`app-release.apk`) |
| **Optimizasyon** | R8 Full Mode (`android.enableR8.fullMode=true`), Gradle Build Cache, `esbuild` `debugger` temizliği, modüler Vite `manualChunks` paket bölme |
| **Ağ Güvenliği** | `cleartextTrafficPermitted="false"` (yalnızca HTTPS/TLS) |
| **İzinler (Minimum Yetki)** | `INTERNET`, `ACCESS_NETWORK_STATE`, `AD_ID`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` |
| **Reklam SDK** | **Google AdMob** (`@capacitor-community/admob@8.5.1` + Google UMP Consent SDK). WebView içinde Google AdSense betikleri `isNativeApp()` ile tamamen devre dışıdır. |
| **Uzaktan Reklam Kontrolü** | `GET /api/mobile/v1/ads` (yönetim: Admin Panel → **AdSense / Reklam** sekmesi → **Android Google AdMob** kartı, `GET/POST /api/admin/admob`) |
| **Geçiş (Interstitial) Sınırları** | Yalnızca bilgilendirici sayfalarda (`/blog`, `/ilac-rehberi`, `/saglik-araclari`, `/turist-ilac-muadilleri-rehberi`, `/sss`), en az 3 sayfa geçişi sonrası ve en az 120–240 sn bekleme süresiyle (varsayılan `240 sn`) |
| **Acil Ekran Koruması** | `/en-yakin-hastane`, `/ilk-yardim`, `/deprem`, `/gizlilik-politikasi` sayfalarında banner ve interstitial reklam otomatik gizlenir |
| **Çoklu Dil Desteği** | 15 Dil (`tr-TR`, `en-US`, `de-DE`, `ar`, `ru-RU`, `fr-FR`, `fa`, `nl-NL`, `pl-PL`, `uk`, `ro`, `it-IT`, `es-ES`, `zh-CN`, `ka-GE`) |
| **Mağaza Görsel Paketi** | **135 PNG** (15 dil × 9 görsel: 512×512 ikon, 1024×500 özellik grafiği, 5 adet 1080×1920 telefon ekranı, 7" & 10" 1920×1200 tablet görselleri) |
| **Gizlilik Politikası URL** | `https://nobetcieczane.life/gizlilik-politikasi` |
| **`app-ads.txt` URL** | `https://nobetcieczane.life/app-ads.txt` (`google.com, pub-7609934234911329, DIRECT, f08c47fec0942fa0`) |

---

## 2. Google AdMob Canlı (Production) Kimliklerini Girme

Mevcut derleme, güvenli geliştirme ve inceleme için Google'ın resmi **AdMob Test Kimlikleri** (`testMode: true`) ile yapılandırılmıştır (test kimlikleri hesabınızın geçersiz trafik nedeniyle kısıtlanmasını önler).

### Yöntem A — Yönetim Panelinden (Önerilen: Birim ID'lerini APK Yeniden Derlemeden Değiştirme)
1. **Admin Panel → AdSense / Reklam** sekmesindeki **Android Google AdMob** kartını açın.
2. **Banner Ad Unit ID**, **Interstitial Ad Unit ID**, **Cooldown (sn)**, **Min Sayfa Geçişi** ve **Test Modu (`false`)** ayarlarını kaydedin (`POST /api/admin/admob`).
3. Uygulama açılışta ve `mobile-sync` güncellemesinde `GET /api/mobile/v1/ads` uç noktasından yeni yapılandırmayı otomatik çeker.
4. `androidAppId` (`ca-app-pub-...~...`) AndroidManifest meta-verisine derleme zamanında gömüldüğü için, yeni App ID tanımladığınızda kartta üretilen derleme komutunu bir kez çalıştırmanız gerekir.

### Yöntem B — Derleme Zamanı Ortam Değişkenleriyle
```bash
ADMOB_ANDROID_APP_ID="ca-app-pub-7609934234911329~YYYYYYYYYY" \
VITE_ADMOB_BANNER_ID="ca-app-pub-7609934234911329/ZZZZZZZZZZ" \
VITE_ADMOB_INTERSTITIAL_ID="ca-app-pub-7609934234911329/WWWWWWWWWW" \
VITE_ADMOB_TEST_MODE="false" \
npm run android:release
```

Alternatif olarak `android/keystore.properties` içine `admobAppId=...` ekleyebilir veya GitHub Actions Secrets bölümüne şu 3 secret'ı tanımlayabilirsiniz:
- `ADMOB_ANDROID_APP_ID`
- `VITE_ADMOB_BANNER_ID`
- `VITE_ADMOB_INTERSTITIAL_ID`

> **Önemli:** Google Play Console → **Mağaza Ayarları → Geliştirici Web Sitesi** alanına mutlaka `https://nobetcieczane.life` yazın. Böylece Google AdMob, `https://nobetcieczane.life/app-ads.txt` dosyasını otomatik doğrular.

---

## 3. Google Play Console Zorunlu Form Yanıtları

### A. Gizlilik Politikası (Privacy Policy)
- **URL:** `https://nobetcieczane.life/gizlilik-politikasi`
- Uygulama içi 1 dokunuşla erişim: Alt bilgi (Footer) ve Mobil Menü → **11. Gizlilik & Yasal**.
- Uygulama içindeki gizlilik sayfasında **Google UMP "Reklam Gizlilik Tercihlerini Yönet"** butonu ve canlı AdMob/UMP durum satırı (Aktif/Kapalı, Test/Canlı, UMP onay durumu) bulunur.

### B. Reklamlar (Ads Declaration)
- **Uygulamanız reklam içeriyor mu?** → **Evet, uygulamam reklam içeriyor** (Google AdMob SDK entegre edildiği için mutlaka **Evet** seçin).

### C. Reklam Kimliği (Advertising ID / `AD_ID` Beyanı)
- **Uygulamanız reklam kimliği kullanıyor mu?** → **Evet**
- **Kullanım amaçları:**
  - **Reklamcılık veya pazarlama (Advertising or marketing)**
  - **Sahteciliği önleme, güvenlik ve uyumluluk (Fraud prevention, security, and compliance)**

### D. Veri Güvenliği (Data Safety Formu)
1. **Veri topluyor veya paylaşıyor mu?** → **Evet**
2. **Aktarım sırasında şifreleme var mı?** → **Evet** (HTTPS/TLS zorunlu)
3. **Veri Türleri:**
   - **Konum → Yaklaşık Konum & Hassas Konum:** İsteğe bağlı, yalnızca ön planda, sadece **Uygulama işlevselliği** için (paylaşılmıyor).
   - **Cihaz kimlikleri veya diğer kimlikler (Device or other IDs — Advertising ID):** Google AdMob SDK tarafından reklam sunumu ve sahtecilik önleme amacıyla işlenir (**Reklamcılık veya pazarlama**, **Analitik**, **Sahtecilik önleme**).
   - **Uygulama etkinliği / Tanılama (App interactions / Diagnostics):** AdMob SDK reklam performansı ve yerel hata/çökme tanılama kaydı (`sessionStorage`, kişisel veri içermez).

### E. Sağlık Uygulamaları Beyanı (Health Apps Declaration)
- **Sağlıkla ilgili özellikler sunuyor mu?** → **Evet**
- Kategori: **Sağlık hizmetleri ve yönetimi** / **Tıbbi referans ve eğitim**
- Uygulama içi gizlilik sayfası ve alt bilgide açık **Tıbbi Sorumluluk Reddi** mevcuttur.

### F. Resmi Kurum Uygulaması Beyanı (Government Apps)
- **Devlet kurumuyla ilişkili mi?** → **Hayır** (bağımsız sağlık bilgilendirme portalıdır; T.C. Sağlık Bakanlığı / TEB / TİTCK / AFAD ile resmi bağlantısı yoktur).

### G. Hedef Kitle ve İçerik Derecelendirmesi (IARC)
- **Hedef Kitle:** 13 yaş ve üzeri (veya 18+ — çocuklara yönelik uygulama değildir, `tagForChildDirectedTreatment: false` ve `MaxAdContentRating.General` uygulanır).
- **İçerik Derecelendirmesi:** **PEGI 3 / Herkes (Everyone)**.
- **Uygulama Erişimi:** Tüm işlevler giriş yapmadan kullanılabilir.

---

## 4. Çıktı Dosyaları ve Yeniden Derleme Komutları
- **Google Play'e yüklenecek dosya:** `android/app/build/outputs/bundle/release/app-release.aab`
- **Cihazda test için dosya:** `android/app/build/outputs/apk/release/app-release.apk`
- **15 dil mağaza metinleri & 135 PNG:** `play-store-assets/metadata/android/<locale>/` (dağıtım dalı: `android-releases`)
- **Tek komutla yeniden derleme ve görsel üretimi:**
  ```bash
  python3 scripts/generate-play-store-assets.py
  python3 scripts/render-studio-play-assets.py
  npm run android:release
  ```
