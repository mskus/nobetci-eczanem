import { useEffect } from "react";
import { Link } from "wouter";
import { PageIntro } from "@/components/SiteLayout";

export default function CookiePolicy() {
  useEffect(() => {
    document.title = "Çerez (Cookie) Politikası | Nöbetçi Eczanem";
  }, []);

  return (
    <main className="pb-16 bg-slate-50/60">
      <PageIntro
        eyebrow="YASAL BİLGİLENDİRME"
        title="Çerez (Cookie) ve Yerel Depolama Politikası"
        description="Sitemizi daha hızlı ve işlevsel sunmak için kullanılan teknik çerezler, yerel tarayıcı depolama alanları ve reklam çerezleri hakkında detaylı açıklama."
      />

      <div className="container max-w-4xl mx-auto px-4">
        <article className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          <section className="space-y-2 max-w-prose">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              1. Çerez Nedir?
            </h2>
            <p>
              Çerezler ve tarayıcı oturum depolama (localStorage / sessionStorage) kayıtları, bir
              web sitesini ziyaret ettiğinizde tarayıcınız tarafından cihazınızda saklanan küçük
              metin dosyalarıdır. Sitenin seçtiğiniz dili, son baktığınız ili veya temel performans
              tercihlerini hatırlamasına yardımcı olurlar.
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              2. Kullandığımız Çerez Kategorileri
            </h2>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <tr>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Kullanım Amacı</th>
                    <th className="py-3 px-4">Süre</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Zorunlu Teknik Kayıtlar</td>
                    <td className="py-3 px-4 text-slate-600">
                      Dil seçimi (TR/EN/DE/RU/AR), son GPS konum önbelleği ve oturum bütünlüğü.
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600">Oturum / Kısa Süreli</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Performans &amp; Ziyaret Ölçümü</td>
                    <td className="py-3 px-4 text-slate-600">
                      Hangi illerin yoğun arandığını anlamak ve sunucu kapasitesini optimize etmek.
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600">Oturum Bazlı</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Reklam Çerezleri (Google AdSense)</td>
                    <td className="py-3 px-4 text-slate-600">
                      İlgili reklamların gösterilmesi, sıklık sınırı ve geçersiz tıklamaların önlenmesi.
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600">Google Politikası</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2 max-w-prose pt-4 border-t border-slate-100">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              3. Çerezleri Nasıl Kontrol Edebilir veya Silebilirsiniz?
            </h2>
            <p>
              Kullandığınız internet tarayıcısının (Chrome, Safari, Firefox, Edge vb.) gizlilik
              ayarlarından çerezleri dilediğiniz zaman engelleyebilir veya mevcut çerezleri
              temizleyebilirsiniz. Google&apos;ın reklam amaçlı kullandığı çerezleri yönetmek için{" "}
              <a
                href="https://policies.google.com/technologies/ads"
                target="_blank"
                rel="noopener noreferrer"
                className="text-red-700 font-semibold underline"
              >
                Google Reklam Teknolojileri
              </a>{" "}
              sayfasını inceleyebilirsiniz.
            </p>
          </section>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap gap-4 text-xs sm:text-sm font-bold">
            <Link href="/gizlilik-politikasi" className="text-red-700 underline">
              Gizlilik Politikası
            </Link>
            <Link href="/kullanim-kosullari" className="text-red-700 underline">
              Kullanım Koşulları
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
