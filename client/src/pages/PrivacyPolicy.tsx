import { useEffect, useState } from "react";
import { Link } from "wouter";
import { PageIntro } from "@/components/SiteLayout";
import { isNativeApp } from "@/lib/nativeAndroid";
import { getAdMobDiagnostics, openAdPrivacyOptions } from "@/lib/admobService";

export default function PrivacyPolicy() {
  const [consentMessage, setConsentMessage] = useState<string>("");

  useEffect(() => {
    document.title = "Gizlilik Politikası ve KVKK Aydınlatma Metni | Nöbetçi Eczanem";
  }, []);

  const handleManageAdConsent = async () => {
    const opened = await openAdPrivacyOptions();
    setConsentMessage(
      opened
        ? "Reklam gizlilik tercihleri formu açıldı."
        : "Bu bölgede ek onay formu gerekmemektedir; reklam kişiselleştirmesini Android Ayarlar → Gizlilik → Reklamlar menüsünden de yönetebilirsiniz."
    );
  };

  return (
    <main className="pb-16 bg-slate-50/60">
      <PageIntro
        eyebrow="YASAL BİLGİLENDİRME · KVKK, GOOGLE PLAY, ADSENSE & ADMOB"
        title="Gizlilik Politikası ve Kişisel Verilerin Korunması"
        description="Nöbetçi Eczanem kullanıcılarının gizliliğine saygı duyar. Konum verilerinin nasıl işlendiği, çerez kullanımı, Google AdSense ve Android Google AdMob reklam teknolojileri hakkında şeffaf bilgilendirme."
      />

      <div className="container max-w-4xl mx-auto px-4">
        <article className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          <p className="text-xs text-slate-500 border-b border-slate-200 pb-4">
            Son Güncelleme: 2026 · Veri Sorumlusu: Nöbetçi Eczanem (nobetcieczane.life / life.nobetcieczane.app)
          </p>

          <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 space-y-1.5">
            <p>
              <strong>Resmi Kamu Uygulaması Değildir:</strong> Nöbetçi Eczanem bağımsız bir sağlık
              bilgilendirme platformudur; T.C. Sağlık Bakanlığı, Türkiye Eczacılar Birliği (TEB),
              TİTCK veya AFAD ile resmi bir bağlantısı ya da temsil yetkisi bulunmamaktadır.
            </p>
            <p>
              <strong>Tıbbi Sorumluluk Reddi:</strong> Uygulamadaki tüm içerikler yalnızca genel
              bilgilendirme amaçlıdır; tıbbi teşhis veya tedavi yerine geçmez. Acil durumlarda
              derhal <strong>112</strong>&apos;yi arayın.
            </p>
          </section>

          <section className="space-y-2 max-w-prose">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              1. Genel İlkeler ve Toplanan Bilgiler
            </h2>
            <p>
              Nöbetçi Eczanem portalını ve Android uygulamasını kullanmak için üyelik oluşturmanız
              veya adınızı paylaşmanız gerekmez. Hizmeti yalnızca nöbetçi eczane listelemek ve sağlık
              araçlarından yararlanmak amacıyla ziyaret ettiğinizde, yalnızca teknik hizmet sürekliliği
              ve güvenlik için gerekli anonim oturum ve sayfa gezinme verileri işlenir.
            </p>
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              2. Konum (GPS) Verilerinin İşlenmesi ve Android İzinleri
            </h2>
            <p>
              &quot;Konuma En Yakın Nöbetçi Eczane&quot; özelliğini kullandığınızda tarayıcınızdan
              veya Android cihazınızdan açık izninizle yalnızca uygulama ön plandayken enlem ve boylam
              koordinatlarınız alınır. Arka planda konum takibi kesinlikle yapılmaz. Bu koordinatlar
              yalnızca size en yakın eczane ve hastanelerin mesafesini hesaplamak amacıyla anlık
              kullanılır; kimlik bilginizle eşleştirilmez, profil çıkarmak için saklanmaz ve üçüncü
              taraflara satılmaz.
            </p>
            <p className="text-xs sm:text-sm text-slate-600">
              Android uygulaması yalnızca <code>INTERNET</code>, <code>ACCESS_NETWORK_STATE</code>,{" "}
              <code>ACCESS_FINE_LOCATION</code>, <code>ACCESS_COARSE_LOCATION</code> ve reklam
              hizmeti için <code>AD_ID</code> izinlerini kullanır; kamera, rehber, SMS, depolama veya
              doğrudan arama (<code>CALL_PHONE</code>) izni talep etmez.
            </p>
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              3. Google AdSense (Web), Google AdMob (Android) ve Reklam Kimliği (AD_ID)
            </h2>
            <p>
              Bilgilendirme hizmetlerinin ücretsiz sunulabilmesi amacıyla web sitemizde{" "}
              <strong>Google AdSense</strong>, Android uygulamamızda ise{" "}
              <strong>Google AdMob (Google Mobile Ads SDK)</strong> reklam hizmeti kullanılmaktadır.
              Acil hastane, ilk yardım ve deprem ekranlarında kullanıcı güvenliği gereği reklam
              gösterilmez.
            </p>
            <p>
              Google ve iş ortakları, reklam sunumu, sıklık sınırlaması ve sahtecilik önleme
              amacıyla web&apos;de çerezler, Android&apos;de ise <strong>Google Reklam Kimliği (Advertising ID / AD_ID)</strong>{" "}
              kullanabilir. Avrupa Ekonomik Alanı (AEA), Birleşik Krallık ve ilgili bölgelerde
              kişiselleştirilmiş reklam gösterimi için <strong>Google UMP (User Messaging Platform)</strong>{" "}
              onay penceresi üzerinden açık rızanız alınır.
            </p>
            <p>
              Kullanıcılar{" "}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-red-700 font-semibold underline"
              >
                Google Reklam Ayarları
              </a>{" "}
              üzerinden veya Android cihazlarda{" "}
              <strong>Ayarlar → Gizlilik → Reklamlar → Reklam kimliğini sil / sıfırla</strong>{" "}
              adımlarından kişiselleştirilmiş reklamcılığı diledikleri zaman devre dışı
              bırakabilirler. Ayrıca{" "}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-red-700 font-semibold underline"
              >
                aboutads.info
              </a>{" "}
              üzerinden üçüncü taraf tedarikçi tercihlerinizi yönetebilirsiniz.
            </p>
            {isNativeApp() && (
              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={handleManageAdConsent}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl cursor-pointer transition-colors"
                >
                  Reklam Gizlilik Tercihlerini Yönet (Google UMP)
                </button>
                {(() => {
                  const diag = getAdMobDiagnostics();
                  return (
                    <p className="text-[11px] text-slate-500 font-mono">
                      Reklam Durumu: {diag.enabled ? "Aktif" : "Kapalı"} · Mod:{" "}
                      {diag.testMode ? "Test" : "Canlı"} · Onay: {diag.consentStatus}
                    </p>
                  );
                })()}
                {consentMessage && (
                  <p className="text-xs text-slate-600 mt-1">{consentMessage}</p>
                )}
              </div>
            )}
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              4. İletişim Formu, Veri Silme ve 6698 Sayılı KVKK Haklarınız
            </h2>
            <p>
              İletişim sayfası aracılığıyla paylaştığınız ad, e-posta adresi, telefon (isteğe bağlı)
              ve mesaj içeriği yalnızca geri bildirim veya eczane bilgi düzeltme talebinize yanıt
              vermek için saklanır. Uygulama içi yerel tercih ve önbellekleri Android{" "}
              <strong>Ayarlar → Uygulamalar → Nöbetçi Eczanem → Depolama → Verileri Temizle</strong>{" "}
              adımlarından anında silebilir; 6698 sayılı KVKK kapsamındaki haklarınız için{" "}
              <Link href="/iletisim" className="text-red-700 font-semibold underline">
                İletişim Formu
              </Link>{" "}
              veya{" "}
              <a
                href="mailto:destek@nobetcieczane.life"
                className="text-red-700 font-semibold underline"
              >
                destek@nobetcieczane.life
              </a>{" "}
              adresinden bize ulaşabilirsiniz.
            </p>
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              5. İlgili Politikalar
            </h2>
            <div className="flex flex-wrap gap-4 text-xs sm:text-sm font-bold pt-1">
              <Link href="/cerez-politikasi" className="text-red-700 underline">
                Çerez Politikası
              </Link>
              <Link href="/kullanim-kosullari" className="text-red-700 underline">
                Kullanım Koşulları &amp; Tıbbi Sorumluluk Reddi
              </Link>
              <Link href="/hakkimizda" className="text-slate-800 underline">
                Hakkımızda
              </Link>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}
