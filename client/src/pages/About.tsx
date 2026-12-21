import { useEffect } from "react";
import { Link } from "wouter";
import { ShieldCheck, Clock, MapPin, Database, Mail, ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/SiteLayout";

export default function About() {
  useEffect(() => {
    document.title = "Hakkımızda ve Editoryal İlkeler | Nöbetçi Eczanem";
  }, []);

  return (
    <main className="pb-16 bg-slate-50/60">
      <PageIntro
        eyebrow="KURUMSAL BİLGİLENDİRME"
        title="Nöbetçi Eczanem Hakkında"
        description="Türkiye genelinde 81 il ve 973 ilçedeki güncel nöbetçi eczane listelerini, acil hastane noktalarını ve doğrulanmış ilaç bilgi rehberlerini tek bir erişilebilir sağlık portalında sunuyoruz."
      />

      <div className="container max-w-4xl mx-auto px-4 space-y-8">
        <article className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6">
          <header className="space-y-2 pb-6 border-b border-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
              Misyonumuz ve Yayın Politikamız
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Acil Sağlık Anında Doğru Eczaneye En Hızlı Erişim
            </h2>
          </header>

          <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed max-w-prose">
            <p>
              <strong>Nöbetçi Eczanem (nobetcieczane.life)</strong>, gece saatlerinde, pazar günlerinde
              veya resmi tatillerde acil ilaca ihtiyaç duyan vatandaşlar ile Türkiye&apos;yi ziyaret
              eden yabancı misafirlerin en yakın açık nöbetçi eczaneye güvenilir biçimde
              ulaşabilmesi amacıyla geliştirilmiş bağımsız bir dijital sağlık bilgilendirme
              portalıdır.
            </p>
            <p>
              Sistemimiz 6197 sayılı Eczacılar ve Eczaneler Hakkında Kanun ve Türk Eczacıları
              Birliği (TEB) yönetmelikleri çerçevesinde yayımlanan resmi nöbet listelerini esas
              alır. Bölge Eczacı Odaları ve e-Devlet / TİTCK açık veri kaynaklarından sağlanan
              kayıtlar, her gün nöbet devir saati olan 09:00 itibarıyla yenilenir.
            </p>
            <p>
              Nöbetçi eczane haritasının yanı sıra Türkiye İlaç ve Tıbbi Cihaz Kurumu (TİTCK)
              ruhsatlı ilaç fiyat ve etken madde rehberi, SGK katkı payı hesaplayıcısı, en yakın
              acil hastane bulucu, ilk yardım kılavuzu ve çok dilli turist ilaç muadilleri rehberi
              gibi yardımcı araçlar da tamamen ücretsiz sunulmaktadır.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-200">
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <Database size={17} className="text-red-600 shrink-0" />
                <span>Resmi Veri Doğrulama</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                İl Eczacı Odaları ve e-Devlet/TİTCK resmi listeleri öncelikli tutulur; sahte,
                uydurma veya eski tarihli eczane kayıtları kullanıcıya sunulmaz.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <Clock size={17} className="text-red-600 shrink-0" />
                <span>09:00 Nöbet Devir Senkronu</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Her sabah 09:00&apos;da önceki güne ait nöbet kayıtları önbellekten temizlenir ve
                yeni günün nöbet listeleri devreye alınır.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <ShieldCheck size={17} className="text-emerald-700 shrink-0" />
                <span>Tıbbi Tarafsızlık</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Site içerisindeki tüm ilaç ve sağlık yazıları bilgilendirme amaçlıdır; tanı ve
                tedavi kararı yalnızca hekim ve eczacı danışmanlığında verilmelidir.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <MapPin size={17} className="text-red-600 shrink-0" />
                <span>81 İl / 973 İlçe Tam Kapsam</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                İl/ilçe sınırlarına takılmadan GPS koordinatına göre en yakın açık eczaneleri
                hesaplayan harita motoru Türkiye genelinde çalışır.
              </p>
            </div>
          </div>

          <footer className="pt-6 border-t border-slate-200 space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed space-y-1">
              <p>
                <strong className="text-slate-900">Editoryal Sorumluluk ve Doğrulama:</strong> Nöbetçi
                Eczanem Editoryal &amp; Teknik Ekibi · Son editoryal gözden geçirme:{" "}
                <strong className="text-slate-900">18 Aralık 2026</strong>.
              </p>
              <p>
                Nöbetçi eczane listeleri yalnızca resmi Bölge Eczacı Odaları ve e-Devlet / TİTCK
                kaynaklarından çekilir; rehber içerikleri 6197 sayılı Kanun, TEB ve SGK SUT mevzuat
                metinleri referans alınarak hazırlanır ve tıbbi tavsiye niteliği taşımaz.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                <Mail size={16} className="text-red-600 shrink-0" />
                <span>Editoryal ve veri hatası bildirimi: </span>
                <a
                  href="mailto:destek@nobetcieczane.life"
                  className="font-bold text-slate-900 underline"
                >
                  destek@nobetcieczane.life
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                <Link href="/veri-kaynaklari" className="text-slate-700 hover:text-red-700 underline">
                  Veri Kaynakları
                </Link>
                <Link
                  href="/iletisim"
                  className="inline-flex items-center gap-1 text-red-700 hover:underline"
                >
                  <span>Hatalı Bilgi Bildir / İletişim</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </footer>
        </article>
      </div>
    </main>
  );
}
