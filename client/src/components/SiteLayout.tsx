import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Menu,
  Plus,
  X,
  Smartphone,
  Download,
  Sparkles,
  Star,
  ShieldCheck,
  HeartPulse,
  Activity,
  Globe2,
  Pill,
  Building2,
  Syringe,
  ShieldAlert,
  Calculator,
  Wind,
  ExternalLink,
  FileDown,
} from "lucide-react";
import { isAdExcludedPath, useAdSense } from "@/lib/adsenseService";
import { useMobileDownloads, type DownloadActionItem } from "@/lib/mobileDownloadService";
import { AdSenseUnit } from "@/components/AdSenseUnit";
import { SUPPORTED_LANGUAGES, useLanguage } from "@/lib/i18n";
import { OfflineIndicator, PWAInstallButton } from "@/components/PWAInstallControls";
import { isTouristGuidePath } from "@shared/internationalSeo";
import {
  isNativeApp,
  openExternalUrl,
  subscribeNativeUpdate,
  type NativeUpdateInfo,
} from "@/lib/nativeAndroid";

const SUBPAGE_AD_ROUTES = new Set([
  "/en-yakin-hastane",
  "/blog",
  "/ilac-rehberi",
  "/saglik-araclari",
  "/sgk-katki-payi-hesaplayici",
  "/hava-kalitesi-polen",
  "/titck-ilac-geri-cekme",
  "/ilac-etkilesim",
  "/kan-bagisi",
  "/ilk-yardim",
  "/deprem",
  "/deprem-takibi",
  "/sss",
  "/veri-kaynaklari",
  "/hakkimizda",
  "/en/tylenol-in-turkey",
]);

function isSubpageContentRoute(pathname: string): boolean {
  const clean = (pathname || "/").split("?")[0].replace(/\/+$/, "") || "/";
  if (isAdExcludedPath(clean)) return false;
  if (SUBPAGE_AD_ROUTES.has(clean)) return true;
  if (isTouristGuidePath(clean)) return true;
  return false;
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, [query]);

  return matches;
}

type SiteLayoutProps = {
  children: React.ReactNode;
};

export function Brand() {
  const { t } = useLanguage();
  return (
    <Link href="/" className="brand shrink-0" aria-label="Nöbetçi Eczanem ana sayfa">
      <span className="brand-mark" aria-hidden="true">
        <Plus strokeWidth={3.2} />
      </span>
      <span className="brand-copy">
        <strong>{t.brandTop}</strong>
        <span>{t.brandSub}</span>
      </span>
    </Link>
  );
}

export function ProminentLanguageBar({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();
  const primaryLangs = SUPPORTED_LANGUAGES.slice(0, 5);
  const extraLangs = SUPPORTED_LANGUAGES.slice(5);
  const isExtraActive = extraLangs.some((l) => l.code === lang);
  const [showAllLangs, setShowAllLangs] = useState(isExtraActive);

  useEffect(() => {
    if (isExtraActive) setShowAllLangs(true);
  }, [isExtraActive]);

  const renderLangBtn = (item: (typeof SUPPORTED_LANGUAGES)[number]) => {
    const active = lang === item.code;
    return (
      <button
        key={item.code}
        type="button"
        onClick={() => setLang(item.code)}
        className={`notranslate cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-xl font-black transition-all whitespace-nowrap shrink-0 ${
          compact ? "px-2 py-1 text-xs" : "px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm"
        } ${
          active
            ? "bg-red-600 text-white shadow-md ring-2 ring-red-300"
            : "bg-white text-slate-800 hover:bg-red-50 hover:text-red-700 border border-slate-200"
        }`}
        title={`${item.nativeName} (${item.label})`}
        aria-label={`${item.nativeName} (${item.label})`}
      >
        <span className="text-sm sm:text-base leading-none shrink-0" aria-hidden="true">
          {item.flag}
        </span>
        <span className="font-black text-xs tracking-wide">{item.shortLabel}</span>
      </button>
    );
  };

  return (
    <div
      className={`notranslate flex flex-col items-center gap-1.5 max-w-full ${
        compact
          ? "py-0.5"
          : "py-1.5 px-2.5 sm:px-3 bg-slate-100/90 border border-slate-200/90 rounded-2xl shadow-2xs"
      }`}
      role="group"
      aria-label="Language selection / Dil seçimi"
    >
      <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2">
        {primaryLangs.map(renderLangBtn)}
        <button
          type="button"
          onClick={() => setShowAllLangs((prev) => !prev)}
          aria-expanded={showAllLangs}
          className={`notranslate cursor-pointer inline-flex items-center justify-center gap-1 rounded-xl font-black transition-all whitespace-nowrap shrink-0 border ${
            compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"
          } ${
            showAllLangs || isExtraActive
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-200"
          }`}
          title="10 ek turist dili (FR, IR, NL, PL, UA, RO, IT, ES, CN, GE)"
        >
          <Globe2 size={13} className="shrink-0" />
          <span>{showAllLangs ? "−10" : "+10"}</span>
        </button>
      </div>

      {showAllLangs && (
        <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 pt-1 border-t border-slate-200/80 w-full">
          {extraLangs.map(renderLangBtn)}
        </div>
      )}
    </div>
  );
}

export default function SiteLayout({ children }: SiteLayoutProps) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [nativeUpdate, setNativeUpdate] = useState<NativeUpdateInfo | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const { t } = useLanguage();
  const showSubpageAds = !isNativeApp() && isSubpageContentRoute(location);

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  useEffect(() => {
    if (!isNativeApp()) return;
    return subscribeNativeUpdate((info) => {
      setNativeUpdate(info);
    });
  }, []);

  return (
    <div className="site-shell">
      <header className="site-header sticky top-0 z-40">
        <div className="header-inner">
          <Brand />

          <nav className="desktop-nav flex items-center gap-1" aria-label="Ana navigasyon">
            {/* 1. Nöbetçi Eczaneler */}
            <Link
              href="/"
              className={`relative px-2.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                location === "/"
                  ? "bg-red-600 text-white shadow-xs"
                  : "text-gray-800 hover:bg-gray-100 hover:text-gray-950"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
              <span>{t.navDutyPharmacies}</span>
              <span
                className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded border ${
                  location === "/"
                    ? "bg-red-800 text-white border-red-400"
                    : "bg-emerald-100 text-emerald-800 border-emerald-300"
                }`}
              >
                {t.navLiveBadge}
              </span>
            </Link>

            {/* 2. En Yakın Hastane */}
            <Link
              href="/en-yakin-hastane"
              className={`relative px-2.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                location === "/en-yakin-hastane"
                  ? "bg-red-700 text-white shadow-xs"
                  : "text-red-700 bg-red-50/90 border border-red-200 hover:bg-red-100"
              }`}
            >
              <HeartPulse
                size={14}
                className={`shrink-0 ${
                  location === "/en-yakin-hastane" ? "text-white" : "text-red-600 animate-pulse"
                }`}
              />
              <span>{t.navNearestHospital}</span>
              <span className="text-[10px] bg-red-600 text-white font-extrabold px-1.5 py-0.2 rounded shadow-2xs">
                {t.navEmergencyBadge}
              </span>
            </Link>

            {/* 3. İlaç Fiyatları & Rehberi */}
            <Link
              href="/blog"
              className={`px-2.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                location === "/blog"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-amber-900 bg-amber-50/90 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              <Pill
                size={14}
                className={location === "/blog" ? "text-white shrink-0" : "text-amber-600 shrink-0"}
              />
              <span>{t.navDrugGuide}</span>
              <span className="text-[10px] bg-amber-600 text-white font-extrabold px-1.5 py-0.2 rounded">
                {t.navPricesBadge}
              </span>
            </Link>

            {/* 4. Sağlık Portalı & Araçlar */}
            <Link
              href="/saglik-araclari"
              className={`px-2.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                location.startsWith("/saglik-araclari") ||
                location.startsWith("/sgk-katki-payi") ||
                location.startsWith("/hava-kalitesi") ||
                location.startsWith("/titck") ||
                location.startsWith("/ilac-etkilesim") ||
                location.startsWith("/kan-bagisi") ||
                location.startsWith("/ilk-yardim")
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "text-emerald-900 bg-emerald-50/80 border border-emerald-200 hover:bg-emerald-100"
              }`}
            >
              <Activity size={14} className="shrink-0" />
              <span>{t.navHealthPortal}</span>
              <span className="text-[10px] bg-emerald-600 text-white font-extrabold px-1.5 py-0.2 rounded">
                {t.navToolsBadge}
              </span>
            </Link>
          </nav>

          {/* Header Actions: PWA Install + Mobile Menu Button */}
          <div className="header-actions flex items-center gap-1.5 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              className="mobile-menu-button cursor-pointer shrink-0"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? "Menüyü kapat" : "Menüyü aç"}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobil Menü: Tek Ekranda Tek Tıkla Tüm Menüler + Büyük Dil Seçimi */}
        {mobileOpen && (
          <nav
            id="mobile-navigation"
            className="mobile-nav p-3 bg-white border-b border-gray-200 shadow-xl"
            aria-label="Mobil navigasyon"
          >
            <div className="mb-2.5">
              <ProminentLanguageBar />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 font-black text-xs text-red-700"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
                <span className="truncate">1. {t.navDutyPharmacies}</span>
              </Link>

              <Link
                href="/en-yakin-hastane"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 font-black text-xs text-rose-800"
              >
                <HeartPulse size={15} className="text-red-600 shrink-0" />
                <span className="truncate">2. {t.navNearestHospital}</span>
              </Link>

              <Link
                href="/blog"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 flex items-center gap-2 font-black text-xs text-amber-900"
              >
                <Pill size={15} className="text-amber-600 shrink-0" />
                <span className="truncate">3. {t.navDrugGuide}</span>
              </Link>

              <Link
                href="/ilk-yardim"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-red-50/70 border border-red-200 flex items-center gap-2 font-bold text-xs text-slate-900"
              >
                <Activity size={15} className="text-rose-600 shrink-0" />
                <span className="truncate">4. {t.navFirstAid}</span>
              </Link>

              <Link
                href="/sgk-katki-payi-hesaplayici"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 font-bold text-xs text-emerald-900"
              >
                <Calculator size={15} className="text-emerald-600 shrink-0" />
                <span className="truncate">5. {t.navSgkCalc}</span>
              </Link>

              <Link
                href="/ilac-etkilesim"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center gap-2 font-bold text-xs text-indigo-900"
              >
                <Pill size={15} className="text-indigo-600 shrink-0" />
                <span className="truncate">6. {t.navDrugInteraction}</span>
              </Link>

              <Link
                href="/kan-bagisi"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 font-bold text-xs text-slate-800"
              >
                <Syringe size={15} className="text-red-600 shrink-0" />
                <span className="truncate">7. {t.navBloodDonation}</span>
              </Link>

              <Link
                href="/titck-ilac-geri-cekme"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 font-bold text-xs text-slate-800"
              >
                <ShieldAlert size={15} className="text-amber-600 shrink-0" />
                <span className="truncate">8. {t.navDrugRecall}</span>
              </Link>

              <Link
                href="/hava-kalitesi-polen"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 font-bold text-xs text-slate-800"
              >
                <Wind size={15} className="text-cyan-600 shrink-0" />
                <span className="truncate">9. {t.navAirPollen}</span>
              </Link>

              <Link
                href="/veri-kaynaklari"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center gap-2 font-bold text-xs text-indigo-900"
              >
                <ShieldCheck size={15} className="text-indigo-600 shrink-0" />
                <span className="truncate">10. {t.navTokenData}</span>
              </Link>

              <Link
                href="/gizlilik-politikasi"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-2 font-bold text-xs text-emerald-900"
              >
                <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
                <span className="truncate">11. Gizlilik & Yasal</span>
              </Link>
            </div>
          </nav>
        )}
      </header>

      {nativeUpdate && !updateDismissed && (
        <div
          role="status"
          className="bg-emerald-700 text-white px-3 py-2 text-xs flex items-center justify-between gap-2 shadow-sm"
        >
          <div className="min-w-0 flex-1">
            <span className="font-black">Yeni sürüm v{nativeUpdate.latestVersion} hazır!</span>
            {nativeUpdate.releaseNotes && (
              <span className="ml-1.5 text-emerald-100 truncate inline">
                {nativeUpdate.releaseNotes}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openExternalUrl(nativeUpdate.updateUrl)}
              className="bg-white text-emerald-800 font-black px-2.5 py-1 rounded-lg text-[11px] cursor-pointer"
            >
              Güncelle
            </button>
            <button
              type="button"
              aria-label="Güncelleme uyarısını kapat"
              onClick={() => setUpdateDismissed(true)}
              className="p-1 text-emerald-100 hover:text-white cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <div className="pb-20 lg:pb-0">
        {showSubpageAds && (
          <>
            <TopBannerAd />
            <AdRail side="left" adOnly />
            <AdRail side="right" adOnly />
          </>
        )}
        {children}
        {showSubpageAds && (
          <div className="container max-w-6xl mx-auto px-4 my-6">
            <InContentAd />
          </div>
        )}
      </div>

      {/* Modern Mobil Alt Kayan Navigasyon Barı (İlaç Rehberi Ana Menüde!) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1.5 py-1.5 grid grid-cols-5 items-center shadow-2xl"
        aria-label="Mobil alt navigasyon"
      >
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition-all ${
            location === "/"
              ? "text-red-600 font-black"
              : "text-slate-500 font-bold hover:text-slate-900"
          }`}
        >
          <div className="relative">
            <Plus className="w-5 h-5 stroke-[2.8]" />
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          </div>
          <span className="text-[10px] tracking-tight truncate">{t.mobileBottomDuty}</span>
        </Link>

        <Link
          href="/en-yakin-hastane"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition-all ${
            location === "/en-yakin-hastane"
              ? "text-red-600 font-black"
              : "text-slate-500 font-bold hover:text-slate-900"
          }`}
        >
          <HeartPulse className="w-5 h-5" />
          <span className="text-[10px] tracking-tight truncate">{t.mobileBottomHospital}</span>
        </Link>

        <Link
          href="/blog"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition-all ${
            location === "/blog"
              ? "text-amber-600 font-black bg-amber-50"
              : "text-slate-600 font-bold hover:text-slate-900"
          }`}
        >
          <Pill className="w-5 h-5 text-amber-600" />
          <span className="text-[10px] tracking-tight truncate">{t.mobileBottomDrugs}</span>
        </Link>

        <Link
          href="/saglik-araclari"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition-all ${
            location.startsWith("/saglik-araclari") ||
            location.startsWith("/sgk-katki-payi") ||
            location.startsWith("/hava-kalitesi") ||
            location.startsWith("/titck") ||
            location.startsWith("/ilac-etkilesim") ||
            location.startsWith("/kan-bagisi") ||
            location.startsWith("/ilk-yardim")
              ? "text-emerald-700 font-black bg-emerald-50"
              : "text-slate-500 font-bold hover:text-slate-900"
          }`}
        >
          <Activity className="w-5 h-5 text-emerald-600" />
          <span className="text-[10px] tracking-tight truncate">{t.mobileBottomTools}</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl cursor-pointer ${
            mobileOpen ? "text-red-600 font-black bg-red-50" : "text-slate-500 font-bold hover:text-slate-900"
          }`}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          <span className="text-[10px] tracking-tight truncate">{t.mobileBottomAllMenu}</span>
        </button>
      </nav>

      <OfflineIndicator />


      <footer className="site-footer bg-gray-950 text-white pt-12 pb-8 border-t border-gray-800">
        <div className="container max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-gray-800">
            <div className="md:col-span-2 space-y-2.5">
              <Brand />
              <p className="text-xs text-gray-400 max-w-md leading-relaxed">
                Türkiye&apos;nin 81 il ve 973 ilçesinde güncel nöbetçi eczaneler, acil servisler ve
                hastaneler, TİTCK ilaç rehberi ve çok dilli sağlık bilgilendirme portalı.
              </p>
              <p className="text-[11px] text-gray-500 max-w-md leading-relaxed">
                Editoryal &amp; teknik iletişim:{" "}
                <a href="mailto:destek@nobetcieczane.life" className="text-gray-300 underline">
                  destek@nobetcieczane.life
                </a>
              </p>
            </div>

            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 mb-3">
                Sağlık Portalı &amp; Servisler
              </h4>
              <div className="flex flex-col space-y-2 text-xs font-semibold text-gray-300">
                <Link href="/" className="hover:text-red-400">
                  Nöbetçi Eczaneler (Canlı)
                </Link>
                <Link href="/en-yakin-hastane" className="hover:text-red-400">
                  En Yakın Hastane &amp; ASM
                </Link>
                <Link href="/blog" className="hover:text-amber-300">
                  İlaç Fiyatları &amp; Sağlık Rehberi
                </Link>
                <Link href="/sgk-katki-payi-hesaplayici" className="hover:text-emerald-400">
                  SGK Katkı Payı Hesaplayıcı
                </Link>
                <Link href="/titck-ilac-geri-cekme" className="hover:text-amber-400">
                  TİTCK İlaç Geri Çekme Bülteni
                </Link>
                <Link href="/sss" className="hover:text-white">
                  Sıkça Sorulan Sorular (SSS)
                </Link>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 mb-3">
                Kurumsal &amp; Yasal Politikalar
              </h4>
              <div className="flex flex-col space-y-2 text-xs font-semibold text-gray-300">
                <Link href="/hakkimizda" className="hover:text-white">
                  Hakkımızda &amp; Editoryal İlkeler
                </Link>
                <Link href="/gizlilik-politikasi" className="hover:text-white">
                  Gizlilik Politikası (KVKK &amp; AdSense)
                </Link>
                <Link href="/cerez-politikasi" className="hover:text-white">
                  Çerez Politikası
                </Link>
                <Link href="/kullanim-kosullari" className="hover:text-white">
                  Kullanım Koşulları &amp; Tıbbi Uyarı
                </Link>
                <Link href="/veri-kaynaklari" className="hover:text-white">
                  Veri Kaynakları &amp; Doğrulama
                </Link>
                <Link href="/iletisim" className="hover:text-white">
                  Bize Ulaşın / İletişim
                </Link>
                <Link href="/reklam-ver" className="text-gray-400 hover:text-white">
                  Reklam &amp; Sponsorluk
                </Link>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
            <span>
              © 2026 Nöbetçi Eczanem · Bağımsız Sağlık Bilgilendirme Portalı (Resmi Kamu Uygulaması Değildir)
            </span>
            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
              <Link href="/hakkimizda" className="hover:text-gray-300 underline">
                Hakkımızda
              </Link>
              <Link href="/gizlilik-politikasi" className="hover:text-gray-300 underline">
                Gizlilik Politikası
              </Link>
              <Link href="/cerez-politikasi" className="hover:text-gray-300 underline">
                Çerezler
              </Link>
              <Link href="/kullanim-kosullari" className="hover:text-gray-300 underline">
                Kullanım Koşulları
              </Link>
              <Link href="/iletisim" className="hover:text-gray-300 underline">
                İletişim
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function TopBannerAd() {
  const [location] = useLocation();
  const adConfig = useAdSense();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [adStatus, setAdStatus] = useState<"idle" | "filled" | "unfilled">("idle");
  if (isNativeApp()) return null;
  const isAdSenseActive =
    !isAdExcludedPath(location) &&
    adConfig.adsenseEnabled &&
    Boolean(adConfig.publisherId) &&
    adConfig.slots.topBanner.enabled &&
    Boolean(adConfig.slots.topBanner.slotId);

  if (!isAdSenseActive || adStatus === "unfilled") return null;

  return (
    <div
      className={
        adStatus === "filled"
          ? "container max-w-6xl mx-auto px-3 pt-2 pb-1"
          : "container max-w-6xl mx-auto px-3 h-0 overflow-hidden opacity-0 pointer-events-none"
      }
      aria-label="Üst reklam alanı"
    >
      <div className={adStatus === "filled" ? "rounded-xl overflow-hidden bg-slate-50/80 border border-slate-200/70 px-2 py-1.5" : ""}>
        <AdSenseUnit
          publisherId={adConfig.publisherId}
          slotId={adConfig.slots.topBanner.slotId}
          format="horizontal"
          minHeight={isDesktop ? 90 : 60}
          eager
          onStatusChange={setAdStatus}
        />
      </div>
    </div>
  );
}

export function InContentAd({ className = "" }: { className?: string }) {
  const [location] = useLocation();
  const adConfig = useAdSense();
  const [adStatus, setAdStatus] = useState<"idle" | "filled" | "unfilled">("idle");
  if (isNativeApp() || isAdExcludedPath(location) || !adConfig.adsenseEnabled || !adConfig.publisherId) {
    return null;
  }

  const slotId =
    (adConfig.slots.inlineList.enabled && adConfig.slots.inlineList.slotId) ||
    (adConfig.slots.mobileSticky.enabled && adConfig.slots.mobileSticky.slotId) ||
    (adConfig.slots.topBanner.enabled && adConfig.slots.topBanner.slotId) ||
    "";

  if (!slotId || adStatus === "unfilled") return null;

  return (
    <div
      className={
        adStatus === "filled"
          ? `w-full rounded-2xl overflow-hidden bg-slate-50/70 border border-slate-200/70 px-3 py-2 ${className}`
          : "w-full h-0 overflow-hidden opacity-0 pointer-events-none"
      }
      aria-label="İçerik içi reklam alanı"
    >
      <AdSenseUnit
        publisherId={adConfig.publisherId}
        slotId={slotId}
        format="auto"
        minHeight={120}
        onStatusChange={setAdStatus}
      />
    </div>
  );
}

function DownloadActionAnchor({
  item,
  compact = false,
}: {
  item: DownloadActionItem;
  compact?: boolean;
}) {
  const baseClass = compact
    ? "w-full bg-red-600 hover:bg-red-700 text-white font-black text-[11px] py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all"
    : "bg-red-600 hover:bg-red-700 text-white font-black text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all";

  if (item.isFile) {
    return (
      <a
        href={item.href}
        download={item.fileName || true}
        className={baseClass}
      >
        <FileDown size={compact ? 13 : 15} className="shrink-0" />
        <span className="truncate">{item.label}</span>
        {!compact && item.sublabel && (
          <span className="text-[10px] font-bold bg-black/25 px-1.5 py-0.5 rounded shrink-0">
            {item.sublabel}
          </span>
        )}
      </a>
    );
  }

  return (
    <a
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      className={baseClass}
    >
      <ExternalLink size={compact ? 13 : 14} className="shrink-0" />
      <span className="truncate">{item.label}</span>
      {!compact && item.sublabel && (
        <span className="text-[10px] font-bold bg-black/25 px-1.5 py-0.5 rounded shrink-0">
          {item.sublabel}
        </span>
      )}
    </a>
  );
}

export function AdRail({ side, adOnly = false }: { side: "left" | "right"; adOnly?: boolean }) {
  const [location] = useLocation();
  const adConfig = useAdSense();
  const isWideDesktop = useMediaQuery("(min-width: 1536px)");
  const { data: mobileData, items: downloadItems } = useMobileDownloads();
  const [adStatus, setAdStatus] = useState<"idle" | "filled" | "unfilled">("idle");
  if (isNativeApp()) return null;
  const isAdSenseActive =
    !isAdExcludedPath(location) &&
    adConfig.adsenseEnabled &&
    Boolean(adConfig.publisherId) &&
    adConfig.slots.sidebarRail.enabled &&
    Boolean(adConfig.slots.sidebarRail.slotId) &&
    adStatus !== "unfilled";

  const showFilledAdChrome = isAdSenseActive && adStatus === "filled";

  if (!isWideDesktop) return null;
  if (adOnly && !isAdSenseActive) return null;

  return (
    <aside
      className={`hidden 2xl:flex flex-col justify-between fixed top-24 ${
        side === "left" ? "left-4" : "right-4"
      } ${
        showFilledAdChrome
          ? "w-[184px] bg-white/95 text-slate-800 p-2.5 rounded-2xl border border-slate-200/90 shadow-lg"
          : isAdSenseActive
          ? "w-[184px] opacity-0 pointer-events-none"
          : "w-52 bg-gradient-to-b from-gray-900 via-gray-900 to-black text-white p-4 rounded-2xl border border-gray-700 shadow-2xl"
      } z-20`}
      aria-label={`${side === "left" ? "Sol" : "Sağ"} reklam ve mobil uygulama alanı`}
      style={{ minHeight: showFilledAdChrome ? "624px" : isAdSenseActive ? "1px" : "560px" }}
    >
      {isAdSenseActive ? (
        <div className="w-full flex-1 flex flex-col justify-center items-center overflow-hidden">
          <AdSenseUnit
            publisherId={adConfig.publisherId}
            slotId={adConfig.slots.sidebarRail.slotId}
            format="vertical"
            fullWidthResponsive={false}
            width={160}
            minHeight={600}
            eager
            onStatusChange={setAdStatus}
          />
        </div>
      ) : (
        <>
          <div>
            <div className="flex items-center justify-between gap-1 mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-red-400 bg-red-950/80 px-2 py-0.5 rounded border border-red-800">
                MOBİL UYGULAMA
              </span>
              {mobileData.latestVersion ? (
                <span className="text-[10px] font-mono font-bold text-emerald-400">
                  v{mobileData.latestVersion}
                </span>
              ) : (
                <span className="text-[10px] font-bold text-gray-400 flex items-center gap-0.5">
                  <Star size={11} className="text-yellow-400 fill-yellow-400" /> 4.9
                </span>
              )}
            </div>

            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center text-white font-black shadow-lg mx-auto mb-3">
              <Smartphone size={24} />
            </div>

            <h3 className="text-center font-black text-base leading-tight text-white mb-1">
              {mobileData.appName || "Nöbetçi Eczanem"}
            </h3>
            <p className="text-center text-[11px] text-gray-300 font-semibold mb-3">
              iOS &amp; Android Cebinizde!
            </p>

            <div className="p-2.5 bg-gray-800/90 rounded-xl border border-gray-700 space-y-1.5 text-[11px] text-gray-200 mb-3">
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <ShieldCheck size={13} className="shrink-0" /> Canlı GPS Rota Tarifi
              </div>
              <div className="flex items-center gap-1.5 text-red-300 font-bold">
                <Sparkles size={13} className="shrink-0" /> 7/24 Acil Nöbet Listesi
              </div>
              <div className="flex items-center gap-1.5 text-blue-300 font-bold">
                <Plus size={13} className="shrink-0" /> Hastane &amp; İlaç Rehberi
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-800 text-center">
            {downloadItems.length > 0 ? (
              <>
                {downloadItems.slice(0, 2).map((item) => (
                  <DownloadActionAnchor key={item.id} item={item} compact />
                ))}
                {downloadItems.length > 2 && (
                  <a
                    href="#mobil-uygulama-indir"
                    className="block text-[10px] font-bold text-emerald-400 hover:underline pt-0.5"
                  >
                    +{downloadItems.length - 2} diğer indirme seçeneği
                  </a>
                )}
              </>
            ) : (
              <div className="flex justify-center">
                <PWAInstallButton />
              </div>
            )}
            <span className="text-[10px] text-gray-400 block">
              {downloadItems.length > 0 ? "Doğrudan & Ücretsiz İndirme" : "Ana Ekrana Ücretsiz Kur"}
            </span>
          </div>
        </>
      )}
    </aside>
  );
}

export function MobileAd() {
  const [location] = useLocation();
  const adConfig = useAdSense();
  const { data: mobileData, items: downloadItems } = useMobileDownloads();
  const [adStatus, setAdStatus] = useState<"idle" | "filled" | "unfilled">("idle");
  if (isNativeApp()) return null;
  const isAdSenseActive =
    !isAdExcludedPath(location) &&
    adConfig.adsenseEnabled &&
    Boolean(adConfig.publisherId) &&
    adConfig.slots.mobileSticky.enabled &&
    Boolean(adConfig.slots.mobileSticky.slotId) &&
    adStatus !== "unfilled";

  const shouldShowMobileDownloads =
    downloadItems.length > 0 || mobileData.showDownloadBanner || adStatus !== "filled";

  return (
    <div className="container max-w-6xl mx-auto px-2 sm:px-4 my-3 space-y-3">
      {/* 1. Gerçek Google AdSense Yatay Banner Slotu (Yalnızca reklam dolduğunda görünür) */}
      {isAdSenseActive && (
        <div
          className={
            adStatus === "filled"
              ? "w-full rounded-xl overflow-hidden bg-slate-50/80 border border-slate-200/80 px-2 py-1.5"
              : "w-full h-0 overflow-hidden opacity-0 pointer-events-none"
          }
          aria-label="Yatay reklam alanı"
        >
          <AdSenseUnit
            publisherId={adConfig.publisherId}
            slotId={adConfig.slots.mobileSticky.slotId}
            format="horizontal"
            minHeight={90}
            onStatusChange={setAdStatus}
          />
        </div>
      )}

      {/* 2. Gerçek Nöbetçi Eczanem Mobil İndirme Alanı (Admin Panel Link & Dosyalarına Bağlı) */}
      {shouldShowMobileDownloads && (
        <section
          id="mobil-uygulama-indir"
          aria-label="Nöbetçi Eczanem Mobil İndirme Alanı"
          className="bg-gradient-to-r from-gray-900 via-gray-800 to-black text-white p-4 rounded-2xl border border-gray-800 shadow-md space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-red-600 flex items-center justify-center text-white font-bold shrink-0 shadow-sm">
                <Smartphone size={21} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <strong className="text-sm sm:text-base font-black text-white">
                    {mobileData.appName || "Nöbetçi Eczanem Mobil"}
                  </strong>
                  <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/40">
                    ÜCRETSİZ İNDİR
                  </span>
                  {mobileData.latestVersion && (
                    <span className="text-[10px] font-mono font-bold text-gray-300 bg-white/10 px-1.5 py-0.5 rounded">
                      v{mobileData.latestVersion}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-300 mt-0.5">
                  {mobileData.releaseNotes
                    ? mobileData.releaseNotes
                    : "7/24 nöbetçi eczaneler, en yakın hastaneler ve ilaç rehberi telefonunuzda."}
                </p>
              </div>
            </div>

            {downloadItems.length === 1 && (
              <div className="w-full sm:w-auto shrink-0">
                <DownloadActionAnchor item={downloadItems[0]} />
              </div>
            )}

            {downloadItems.length === 0 && (
              <div className="w-full sm:w-auto shrink-0 flex justify-center sm:justify-end">
                <PWAInstallButton />
              </div>
            )}
          </div>

          {downloadItems.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
              {downloadItems.map((item) => (
                <DownloadActionAnchor key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <section className="page-intro py-4">
      <div className="container">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="text-xl sm:text-2xl font-black">{title}</h1>
        <p className="page-intro-description text-xs sm:text-sm text-gray-500">{description}</p>
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="section-heading mb-4">
      <p className="eyebrow uppercase font-bold text-red-600 text-xs tracking-wider">{eyebrow}</p>
      <h2 className="text-xl sm:text-2xl font-black text-gray-900 mt-1">{title}</h2>
      {description && (
        <p className="text-xs sm:text-sm text-gray-600 mt-0.5 max-w-2xl">{description}</p>
      )}
    </div>
  );
}
