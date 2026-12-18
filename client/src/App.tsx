import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch, Router as WouterRouter, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./lib/i18n";
import { trackPageView } from "./lib/analyticsTracker";
import SiteLayout from "./components/SiteLayout";
import Home from "./pages/Home";
import DataSources from "./pages/DataSources";
import Advertise from "./pages/Advertise";
import Blog from "./pages/Blog";
import NearestHospitals from "./pages/NearestHospitals";
import HealthPortalTools from "./pages/HealthPortalTools";
import EarthquakeTracker from "./pages/EarthquakeTracker";
import Contact from "./pages/Contact";
import AdminPanel from "./pages/AdminPanel";
import TouristMedicineGuide from "./pages/TouristMedicineGuide";
import About from "./pages/About";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import CookiePolicy from "./pages/CookiePolicy";
import TermsOfUse from "./pages/TermsOfUse";
import FaqPage from "./pages/FaqPage";
import NotFound from "./pages/NotFound";

function RouteAnalyticsListener() {
  const [location] = useLocation();
  useEffect(() => {
    trackPageView(location);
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
        <Switch>
          {/* Multilingual Clean Homepages & High-Intent Search Landing Routes */}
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

          {/* 5-Language Tourist Pharmacy & Medicine Equivalents Guide */}
          <Route path="/turist-ilac-muadilleri-rehberi" component={TouristMedicineGuide} />
          <Route path="/en/turkey-pharmacy-medicine-guide" component={TouristMedicineGuide} />
          <Route path="/en/tylenol-in-turkey" component={TouristMedicineGuide} />
          <Route path="/de/tuerkei-apotheke-medikamente-ratgeber" component={TouristMedicineGuide} />
          <Route path="/ru/apteki-i-analogi-lekarstv-v-turtsii" component={TouristMedicineGuide} />
          <Route path="/ar/dalil-alsaydaliyat-wa-badail-aladwiya-turkiya" component={TouristMedicineGuide} />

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
          <Route path="/cerez-politikasi" component={CookiePolicy} />
          <Route path="/kullanim-kosullari" component={TermsOfUse} />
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
      </SiteLayout>
    </WouterRouter>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ThemeProvider defaultTheme="light">
          <TooltipProvider>
            <Toaster position="top-center" />
            <Router />
          </TooltipProvider>
        </ThemeProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

