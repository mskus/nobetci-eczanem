import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, HelpCircle } from "lucide-react";
import { PageIntro } from "@/components/SiteLayout";
import { HEALTH_EDITORIAL_GUIDES, PHARMACY_FAQ_ITEMS } from "@shared/editorialGuides";

export default function FaqPage() {
  useEffect(() => {
    document.title = "Nöbetçi Eczane Sıkça Sorulan Sorular ve Mevzuat Rehberi | Nöbetçi Eczanem";
  }, []);

  return (
    <main className="pb-16 bg-slate-50/60">
      <PageIntro
        eyebrow="VATANDAŞ & ZİYARETÇİ REHBERİ"
        title="Sıkça Sorulan Sorular ve Nöbetçi Eczane Rehberi"
        description="Nöbetçi eczane çalışma saatleri, SGK e-Reçete geçerliliği, gece fiyat kuralları, reçetesiz ilaç sınırları ve acil müdahale hakkında kapsamlı bilgi bankası."
      />

      <div className="container max-w-4xl mx-auto px-4 space-y-10">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 pb-4 border-b border-slate-200 flex items-center gap-2">
            <HelpCircle size={20} className="text-red-600 shrink-0" />
            <span>Nöbetçi Eczane Hakkında En Çok Sorulan Sorular</span>
          </h2>

          <div className="divide-y divide-slate-200">
            {PHARMACY_FAQ_ITEMS.map((item, idx) => (
              <article key={item.id} className="py-5 first:pt-1 last:pb-1 space-y-1.5">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {String(idx + 1).padStart(2, "0")}. {item.question}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed max-w-prose">
                  {item.answer}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Derinlemesine Sağlık ve Eczacılık Kılavuzları
            </h2>
            <Link
              href="/blog"
              className="text-xs sm:text-sm font-bold text-red-700 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>İlaç Rehberi</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {HEALTH_EDITORIAL_GUIDES.map((guide) => (
              <article
                key={guide.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 font-medium">
                    {guide.category} · {guide.readMinutes} dk okuma
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {guide.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {guide.summary}
                  </p>
                </div>

                <ul className="space-y-1.5 pt-3 border-t border-slate-100 text-xs text-slate-700">
                  {guide.keyTakeaways.slice(0, 3).map((pt) => (
                    <li key={pt} className="leading-relaxed">
                      • {pt}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Aradığınız yanıtı bulamadınız mı?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Eczane adres güncellemesi veya diğer sorularınız için ekibimize yazabilirsiniz.
            </p>
          </div>
          <Link
            href="/iletisim"
            className="min-h-10 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>İletişim Formuna Git</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </main>
  );
}
