# Nöbetçi Eczanem — Google Play & Reklam Servisleri (AdMob) Yayınlama Rehberi

Bu rehber, **Nöbetçi Eczanem** (`life.nobetcieczane.app`, `v1.2.0` / `versionCode: 3`) uygulamasını **Google AdMob + UMP (GDPR/KVKK) onay sistemi** ile birlikte Google Play Console'da politika ihlali olmadan yayınlamanız için hazırlanmıştır.

---

## 1. Uygulama Teknik Özellikleri (Google Play Şartlarına Tam Uyumlu)

| Özellik | Değer |
| :--- | :--- |
| **Package Name (Application ID)** | `life.nobetcieczane.app` |
| **Sürüm** | `v1.2.0` (`versionCode: 3`) |
| **Min SDK** | API 24 (Android 7.0+) |
| **Target SDK & Compile SDK** | **API 36 (Android 16)** (Google Play API 35+ zorunluluğunu aşar) |
| **Yayın Formatı** | İmzalı **AAB** (`app-release.aab`) + test için **APK** (`app-release.apk`) |
| **Ağ Güvenliği** | `cleartextTrafficPermitted="false"` (yalnızca HTTPS/TLS) |
| **İzinler (Minimum Yetki)** | `INTERNET`, `ACCESS_NETWORK_STATE`, `AD_ID`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` |
| **Reklam SDK** | **Google AdMob** (`@capacitor-community/admob` + Google UMP Consent SDK) |
| **Acil Ekran Koruması** | `/en-yakin-hastane`, `/ilk-yardim`, `/deprem`, `/gizlilik-politikasi` sayfalarında reklam otomatik gizlenir |
| **Çoklu Dil Desteği** | 15 Dil (`tr`, `en`, `de`, `ar`, `ru`, `fr`, `fa`, `nl`, `pl`, `uk`, `ro`, `it`, `es`, `zh`, `ka`) |
| **Gizlilik Politikası URL** | `https://nobetcieczane.life/gizlilik-politikasi` |
| **`app-ads.txt` URL** | `https://nobetcieczane.life/app-ads.txt` (Admin Panel'deki AdSense/AdMob `pub-` ID ile otomatik sunulur) |

---

## 2. Google AdMob Canlı (Production) Kimliklerini Girme

Mevcut derleme, güvenli geliştirme ve inceleme için Google'ın resmi **AdMob Test Kimlikleri** ile yapılandırılmıştır (test kimlikleri hesabınızın geçersiz trafik nedeniyle banlanmasını engeller).

Google Play'de canlı reklam geliri başlatmadan önce Google AdMob konsolundan alacağınız kendi kimliklerinizle derleyin:

```bash
ADMOB_ANDROID_APP_ID="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY" \
VITE_ADMOB_BANNER_ID="ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ" \
VITE_ADMOB_INTERSTITIAL_ID="ca-app-pub-XXXXXXXXXXXXXXXX/WWWWWWWWWW" \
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
- Uygulama içindeki gizlilik sayfasında **Google UMP "Reklam Gizlilik Tercihlerini Yönet"** butonu hazırdır.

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
   - **Uygulama etkinliği / Tanılama (App interactions / Diagnostics):** AdMob SDK reklam performansı ve çökme kararlılığı için.

### E. Sağlık Uygulamaları Beyanı (Health Apps Declaration)
- **Sağlıkla ilgili özellikler sunuyor mu?** → **Evet**
- Kategori: **Sağlık hizmetleri ve yönetimi** / **Tıbbi referans ve eğitim**
- Uygulama içi gizlilik sayfası ve alt bilgide açık **Tıbbi Sorumluluk Reddi** mevcuttur.

### F. Resmi Kurum Uygulaması Beyanı (Government Apps)
- **Devlet kurumuyla ilişkili mi?** → **Hayır** (bağımsız sağlık bilgilendirme portalıdır; T.C. Sağlık Bakanlığı / TEB / AFAD ile resmi bağlantısı yoktur).

### G. Hedef Kitle ve İçerik Derecelendirmesi (IARC)
- **Hedef Kitle:** 13 yaş ve üzeri (veya 18+ — çocuklara yönelik uygulama değildir, böylece Google Play Families/COPPA reklam kısıtlamasına takılmaz).
- **İçerik Derecelendirmesi:** **PEGI 3 / Herkes (Everyone)**.
- **Uygulama Erişimi:** Tüm işlevler giriş yapmadan kullanılabilir.

---

## 4. Çıktı Dosyaları ve Derleme Komutu
- **Google Play'e yüklenecek dosya:** `android/app/build/outputs/bundle/release/app-release.aab`
- **Cihazda test için dosya:** `android/app/build/outputs/apk/release/app-release.apk`
- Tek komutla yeniden derleme:
  ```bash
  npm run android:release
  ```
