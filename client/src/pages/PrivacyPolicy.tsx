import { useEffect } from "react";
import { Link } from "wouter";
import { PageIntro } from "@/components/SiteLayout";

export default function PrivacyPolicy() {
  useEffect(() => {
    document.title = "Gizlilik Politikası ve KVKK Aydınlatma Metni | Nöbetçi Eczanem";
  }, []);

  return (
    <main className="pb-16 bg-slate-50/60">
      <PageIntro
        eyebrow="YASAL BİLGİLENDİRME · KVKK & ADSENSE"
        title="Gizlilik Politikası ve Kişisel Verilerin Korunması"
        description="Nöbetçi Eczanem kullanıcılarının gizliliğine saygı duyar. Konum verilerinin nasıl işlendiği, çerez kullanımı ve Google AdSense reklam teknolojileri hakkında şeffaf bilgilendirme."
      />

      <div className="container max-w-4xl mx-auto px-4">
        <article className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          <p className="text-xs text-slate-500 border-b border-slate-200 pb-4">
            Son Güncelleme: 2026 · Veri Sorumlusu: Nöbetçi Eczanem (nobetcieczane.life)
          </p>

          <section className="space-y-2 max-w-prose">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              1. Genel İlkeler ve Toplanan Bilgiler
            </h2>
            <p>
              Nöbetçi Eczanem portalını kullanmak için üyelik oluşturmanız veya adınızı paylaşmanız
              gerekmez. Siteyi yalnızca nöbetçi eczane listelemek ve sağlık araçlarından yararlanmak
              amacıyla ziyaret ettiğinizde, yalnızca teknik hizmet sürekliliği ve güvenlik için
              gerekli anonim oturum ve sayfa gezinme verileri işlenir.
            </p>
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              2. Konum (GPS) Verilerinin İşlenmesi
            </h2>
            <p>
              &quot;Konuma En Yakın Nöbetçi Eczane&quot; özelliğini kullandığınızda tarayıcınızdan
              açık izninizle enlem ve boylam koordinatlarınız alınır. Bu koordinatlar yalnızca size
              en yakın eczane ve hastanelerin mesafesini hesaplamak amacıyla anlık kullanılır; kimlik
              bilginizle eşleştirilmez, profil çıkarmak için saklanmaz ve üçüncü taraflara
              satılmaz.
            </p>
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              3. Google AdSense ve Üçüncü Taraf Reklam Çerezleri
            </h2>
            <p>
              Sitemizdeki bilgilendirme hizmetlerinin ücretsiz sunulabilmesi amacıyla{" "}
              <strong>Google AdSense</strong> reklam hizmeti kullanılabilmektedir. Google dahil
              üçüncü taraf tedarikçiler, kullanıcının bu web sitesine veya diğer web sitelerine
              yaptığı önceki ziyaretlere dayanarak reklam sunmak için çerezler kullanır.
            </p>
            <p>
              Google&apos;ın reklam çerezlerini kullanması, kendisinin ve iş ortaklarının
              kullanıcılarınıza sitenize ve/veya internet üzerindeki diğer sitelere yaptıkları
              ziyaretlere göre reklam sunmasına olanak tanır. Kullanıcılar{" "}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-red-700 font-semibold underline"
              >
                Google Reklam Ayarları
              </a>{" "}
              sayfasını ziyaret ederek kişiselleştirilmiş reklamcılığı devre dışı bırakabilirler.
              Ayrıca{" "}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-red-700 font-semibold underline"
              >
                aboutads.info
              </a>{" "}
              üzerinden üçüncü taraf tedarikçi çerez tercihlerinizi yönetebilirsiniz.
            </p>
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              4. İletişim Formu ve 6698 Sayılı KVKK Haklarınız
            </h2>
            <p>
              İletişim sayfası aracılığıyla paylaştığınız ad, e-posta adresi, telefon (isteğe bağlı)
              ve mesaj içeriği yalnızca geri bildirim veya eczane bilgi düzeltme talebinize yanıt
              vermek için saklanır. 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK)
              kapsamında verilerinizin silinmesini veya bilgi talep etmek için{" "}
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
