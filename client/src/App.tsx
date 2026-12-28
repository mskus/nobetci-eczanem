import { Suspense, lazy, useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Route, Switch, Router as WouterRouter, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./lib/i18n";
import { trackPageView } from "./lib/analyticsTracker";
import {
  maybeShowInterstitialOnRouteChange,
  syncAdMobBannerForRoute,
} from "./lib/admobService";
import SiteLayout from "./components/SiteLayout";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";

const DataSources = lazy(() => import("./pages/DataSources"));
const Advertise = lazy(() => import("./pages/Advertise"));
const Blog = lazy(() => import("./pages/Blog"));
const NearestHospitals = lazy(() => import("./pages/NearestHospitals"));
const HealthPortalTools = lazy(() => import("./pages/HealthPortalTools"));
const EarthquakeTracker = lazy(() => import("./pages/EarthquakeTracker"));
const Contact = lazy(() => import("./pages/Contact"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const TouristMedicineGuide = lazy(() => import("./pages/TouristMedicineGuide"));
const About = lazy(() => import("./pages/About"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const CookiePolicy = lazy(() => import("./pages/CookiePolicy"));
const TermsOfUse = lazy(() => import("./pages/TermsOfUse"));
const FaqPage = lazy(() => import("./pages/FaqPage"));

function PageFallback() {
  return (
    <div className="min-h-[45vh] flex items-center justify-center px-4 text-sm font-bold text-slate-500">
      Sayfa yükleniyor...
    </div>
  );
}

function RouteAnalyticsListener() {
  const [location] = useLocation();
  useEffect(() => {
    trackPageView(location);
    syncAdMobBannerForRoute(location).catch(() => {});
    maybeShowInterstitialOnRouteChange(location).catch(() => {});
  }, [location]);
  return null;
}

function Router() {
  // Backward compatibility: redirect legacy /#/path bookmarks cleanly to /path
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash.startsWith("#/")) {
      const cleanPath = window.location.hash.slice(1);
      window.history.replaceState(null, "", cleanPath);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  }, []);

  return (
    <WouterRouter>
      <RouteAnalyticsListener />
      <SiteLayout>
        <Suspense fallback={<PageFallback />}>
          <Switch>
            {/* Multilingual Clean Homepages & High-Intent Search Landing Routes (15 Languages) */}
            <Route path="/" component={Home} />
            <Route path="/en" component={Home} />
            <Route path="/en/pharmacy-near-me" component={Home} />
            <Route path="/en/24-hour-pharmacy" component={Home} />
            <Route path="/en/pharmacy-on-duty-near-me" component={Home} />
            <Route path="/de" component={Home} />
            <Route path="/ru" component={Home} />
            <Route path="/ar" component={Home} />
            <Route path="/ar/aqrab-saydaliya-munawaba" component={Home} />
            <Route path="/ar/saydaliya-munawaba" component={Home} />
            <Route path="/fr" component={Home} />
            <Route path="/fr/pharmacie-de-garde" component={Home} />
            <Route path="/fr/pharmacie-ouverte-turquie" component={Home} />
            <Route path="/fa" component={Home} />
            <Route path="/fa/darookhaneh-shabaneh-roozi" component={Home} />
            <Route path="/fa/nazdiktarin-darookhaneh" component={Home} />
            <Route path="/nl" component={Home} />
            <Route path="/nl/dienstapotheek-turkije" component={Home} />
            <Route path="/nl/apotheek-in-de-buurt" component={Home} />
            <Route path="/pl" component={Home} />
            <Route path="/pl/apteka-dyzurna-turcja" component={Home} />
            <Route path="/pl/apteka-calodobowa" component={Home} />
            <Route path="/uk" component={Home} />
            <Route path="/uk/cherhova-apteka-turechchyna" component={Home} />
            <Route path="/uk/tsilodobova-apteka" component={Home} />
            <Route path="/ro" component={Home} />
            <Route path="/ro/farmacie-de-garda-turcia" component={Home} />
            <Route path="/ro/farmacie-non-stop" component={Home} />
            <Route path="/it" component={Home} />
            <Route path="/it/farmacia-di-turno-turchia" component={Home} />
            <Route path="/it/farmacia-aperta-ora" component={Home} />
            <Route path="/es" component={Home} />
            <Route path="/es/farmacia-de-guardia-turquia" component={Home} />
            <Route path="/es/farmacia-24-horas" component={Home} />
            <Route path="/zh" component={Home} />
            <Route path="/zh/turkey-24h-pharmacy" component={Home} />
            <Route path="/zh/pharmacy-near-me" component={Home} />
            <Route path="/ka" component={Home} />
            <Route path="/ka/morige-aftiaqi-turqeti" component={Home} />
            <Route path="/ka/24-saatiani-aftiaqi" component={Home} />

            {/* 15-Language Tourist Pharmacy & Medicine Equivalents Guide */}
            <Route path="/turist-ilac-muadilleri-rehberi" component={TouristMedicineGuide} />
            <Route path="/en/turkey-pharmacy-medicine-guide" component={TouristMedicineGuide} />
            <Route path="/en/tylenol-in-turkey" component={TouristMedicineGuide} />
            <Route path="/de/tuerkei-apotheke-medikamente-ratgeber" component={TouristMedicineGuide} />
            <Route path="/ru/apteki-i-analogi-lekarstv-v-turtsii" component={TouristMedicineGuide} />
            <Route path="/ar/dalil-alsaydaliyat-wa-badail-aladwiya-turkiya" component={TouristMedicineGuide} />
            <Route path="/fr/guide-pharmacie-medicaments-turquie" component={TouristMedicineGuide} />
            <Route path="/fa/rahnama-darookhaneh-va-daru-dar-turkiye" component={TouristMedicineGuide} />
            <Route path="/nl/apotheek-en-medicijnen-gids-turkije" component={TouristMedicineGuide} />
            <Route path="/pl/apteka-i-zamienniki-lekow-turcja" component={TouristMedicineGuide} />
            <Route path="/uk/apteki-ta-analohy-likiv-turechchyna" component={TouristMedicineGuide} />
            <Route path="/ro/ghid-farmacie-medicamente-turcia" component={TouristMedicineGuide} />
            <Route path="/it/guida-farmacie-medicinali-turchia" component={TouristMedicineGuide} />
            <Route path="/es/guia-farmacias-medicamentos-turquia" component={TouristMedicineGuide} />
            <Route path="/zh/turkey-pharmacy-medicine-guide" component={TouristMedicineGuide} />
            <Route path="/ka/turqeti-aftiaqi-da-tsamlebis-gzamkvlevi" component={TouristMedicineGuide} />

            {/* Core Turkish Health Portal Routes */}
            <Route path="/deprem" component={EarthquakeTracker} />
            <Route path="/deprem-takibi" component={EarthquakeTracker} />
            <Route path="/en-yakin-hastane" component={NearestHospitals} />
            <Route path="/saglik-araclari" component={HealthPortalTools} />
            <Route path="/sgk-katki-payi-hesaplayici" component={HealthPortalTools} />
            <Route path="/hava-kalitesi-polen" component={HealthPortalTools} />
            <Route path="/titck-ilac-geri-cekme" component={HealthPortalTools} />
            <Route path="/ilac-etkilesim" component={HealthPortalTools} />
            <Route path="/kan-bagisi" component={HealthPortalTools} />
            <Route path="/ilk-yardim" component={HealthPortalTools} />
            <Route path="/ilac-rehberi" component={Blog} />
            <Route path="/blog" component={Blog} />
            <Route path="/veri-kaynaklari" component={DataSources} />
            <Route path="/reklam-ver" component={Advertise} />
            <Route path="/iletisim" component={Contact} />
            <Route path="/hakkimizda" component={About} />
            <Route path="/gizlilik-politikasi" component={PrivacyPolicy} />
            <Route path="/privacy-policy" component={PrivacyPolicy} />
            <Route path="/cerez-politikasi" component={CookiePolicy} />
            <Route path="/kullanim-kosullari" component={TermsOfUse} />
            <Route path="/terms" component={TermsOfUse} />
            <Route path="/sss" component={FaqPage} />
            <Route path="/yonetim-kapisi-2026" component={AdminPanel} />
            <Route path="/admin" component={AdminPanel} />
            <Route path="/404" component={NotFound} />

            {/* Clean Multilingual & Turkish SEO City/District Landing Pages */}
            <Route path="/:lang/:citySlug/:districtRoute" component={Home} />
            <Route path="/:lang/:cityRoute" component={Home} />
            <Route path="/:citySlug/:districtRoute" component={Home} />
            <Route path="/:cityRoute" component={Home} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </SiteLayout>
    </WouterRouter>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ThemeProvider defaultTheme="light">
          <Toaster position="top-center" />
          <Router />
        </ThemeProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

