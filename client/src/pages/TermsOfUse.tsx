import { useEffect } from "react";
import { Link } from "wouter";
import { PageIntro } from "@/components/SiteLayout";

export default function TermsOfUse() {
  useEffect(() => {
    document.title = "Kullanım Koşulları ve Tıbbi Sorumluluk Reddi | Nöbetçi Eczanem";
  }, []);

  return (
    <main className="pb-16 bg-slate-50/60">
      <PageIntro
        eyebrow="YASAL BİLGİLENDİRME"
        title="Kullanım Koşulları ve Tıbbi Sorumluluk Reddi"
        description="Nöbetçi Eczanem hizmetlerinin kapsamı, resmi nöbet listeleriyle ilgili doğrulama yükümlülüğü ve ilaç/sağlık rehberleri için tıbbi sorumluluk sınırları."
      />

      <div className="container max-w-4xl mx-auto px-4">
        <article className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          <section className="space-y-2 max-w-prose">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              1. Bilgilendirme Amaçlı Sağlık ve Tıbbi Sorumluluk Reddi
            </h2>
            <p>
              Nöbetçi Eczanem portalında sunulan ilaç fiyatları, etken madde açıklamaları, SGK
              katılım payı hesaplamaları, ilaç etkileşim kontrolü ve ilk yardım rehberleri yalnızca
              genel bilgilendirme amacıyla hazırlanmıştır. Bu bilgiler hiçbir koşulda hekim
              muayenesinin, tıbbi teşhisin veya eczacınızın yüz yüze danışmanlığının yerine
              geçmez.
            </p>
            <p>
              Acil tıbbi durumlarda vakit kaybetmeden <strong>112 Acil Çağrı Merkezi</strong>&apos;ni
              arayınız veya en yakın hastane acil servisine başvurunuz.
            </p>
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              2. Nöbet Listeleri ve Ani Değişiklikler Hakkında
            </h2>
            <p>
              Nöbetçi eczane bilgileri ilgili ilin Bölge Eczacı Odası ve e-Devlet/TİTCK
              kayıtlarından otomatik olarak senkronize edilir. Bununla birlikte mazeret, sağlık
              sorunu veya teknik arıza gibi mücbir sebeplerle İl Sağlık Müdürlüğü onayıyla gün
              içinde nöbet değişimi yapılabilmektedir. Özellikle gece geç saatlerde yola çıkmadan
              önce kartta yer alan telefon numarasından eczaneyi arayarak teyit almanız önemle
              tavsiye edilir.
            </p>
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              3. Fikri Mülkiyet ve Kullanım Sınırları
            </h2>
            <p>
              Site arayüzü, özgün editoryal sağlık rehberleri ve yazılım altyapısı Nöbetçi
              Eczanem&apos;e aittir. Portal içeriklerinin otomatik botlarla kopyalanarak başka
              sistemlere izinsiz aktarılması, sistem bütünlüğünü bozacak yoğun istek gönderilmesi
              yasaktır.
            </p>
          </section>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap gap-4 text-xs sm:text-sm font-bold">
            <Link href="/gizlilik-politikasi" className="text-red-700 underline">
              Gizlilik Politikası
            </Link>
            <Link href="/cerez-politikasi" className="text-red-700 underline">
              Çerez Politikası
            </Link>
            <Link href="/iletisim" className="text-slate-800 underline">
              Hata Bildir / İletişim
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
