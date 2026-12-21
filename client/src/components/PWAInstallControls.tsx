import { useEffect, useState } from "react";
import { Download, Smartphone, WifiOff, X } from "lucide-react";
import { useLanguage, type SupportedLang } from "@/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const PWA_LABELS: Record<
  SupportedLang,
  {
    installBtn: string;
    iosBtn: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    close: string;
    offlineMsg: string;
  }
> = {
  tr: {
    installBtn: "Uygulamayı Kur",
    iosBtn: "Ana Ekrana Ekle",
    iosTitle: "iPhone / iPad Ana Ekrana Ekle",
    iosStep1: "1. Safari alt çubuğundaki Paylaş (↑) simgesine dokunun.",
    iosStep2: "2. Aşağı kaydırıp 'Ana Ekrana Ekle' seçeneğine dokunun.",
    close: "Kapat",
    offlineMsg: "Çevrimdışı Mod — Son kaydedilen nöbetçi eczane verileri gösteriliyor.",
  },
  en: {
    installBtn: "Install App",
    iosBtn: "Add to Home",
    iosTitle: "Install on iPhone / iPad",
    iosStep1: "1. Tap the Share icon in the Safari toolbar.",
    iosStep2: "2. Scroll down and tap 'Add to Home Screen'.",
    close: "Close",
    offlineMsg: "Offline Mode — Showing cached pharmacy data.",
  },
  de: {
    installBtn: "App installieren",
    iosBtn: "Zum Home-Bildschirm",
    iosTitle: "Auf iPhone / iPad installieren",
    iosStep1: "1. Tippen Sie in Safari auf das Teilen-Symbol.",
    iosStep2: "2. Tippen Sie auf 'Zum Home-Bildschirm'.",
    close: "Schließen",
    offlineMsg: "Offline-Modus — Zwischengespeicherte Apothekendaten aktiv.",
  },
  ru: {
    installBtn: "Установить",
    iosBtn: "На экран Домой",
    iosTitle: "Установка на iPhone / iPad",
    iosStep1: "1. Нажмите кнопку «Поделиться» в панели Safari.",
    iosStep2: "2. Выберите «На экран „Домой“».",
    close: "Закрыть",
    offlineMsg: "Офлайн-режим — показаны сохранённые данные аптек.",
  },
  ar: {
    installBtn: "تثبيت التطبيق",
    iosBtn: "إضافة للشاشة",
    iosTitle: "التثبيت على iPhone / iPad",
    iosStep1: "1. اضغط على زر المشاركة في متصفح Safari.",
    iosStep2: "2. اختر 'إضافة إلى الشاشة الرئيسية'.",
    close: "إغلاق",
    offlineMsg: "وضع عدم الاتصال — يتم عرض بيانات الصيدليات المحفوظة.",
  },
  fr: {
    installBtn: "Installer l'app",
    iosBtn: "Sur l'écran d'accueil",
    iosTitle: "Installer sur iPhone / iPad",
    iosStep1: "1. Touchez Partager dans la barre Safari.",
    iosStep2: "2. Touchez « Sur l'écran d'accueil ».",
    close: "Fermer",
    offlineMsg: "Mode hors ligne — données enregistrées affichées.",
  },
  fa: {
    installBtn: "نصب اپلیکیشن",
    iosBtn: "افزودن به صفحه",
    iosTitle: "نصب روی آیفون / آیپد",
    iosStep1: "۱. در سافاری دکمه Share را بزنید.",
    iosStep2: "۲. گزینه Add to Home Screen را انتخاب کنید.",
    close: "بستن",
    offlineMsg: "حالت آفلاین — آخرین اطلاعات داروخانه‌ها نمایش داده می‌شود.",
  },
  nl: {
    installBtn: "App installeren",
    iosBtn: "Zet op beginscherm",
    iosTitle: "Installeren op iPhone / iPad",
    iosStep1: "1. Tik op het Deel-icoon in Safari.",
    iosStep2: "2. Tik op 'Zet op beginscherm'.",
    close: "Sluiten",
    offlineMsg: "Offline modus — opgeslagen apotheekgegevens getoond.",
  },
  pl: {
    installBtn: "Zainstaluj aplikację",
    iosBtn: "Dodaj do ekranu",
    iosTitle: "Instalacja na iPhone / iPad",
    iosStep1: "1. Stuknij ikonę Udostępnij w Safari.",
    iosStep2: "2. Wybierz 'Do ekranu początkowego'.",
    close: "Zamknij",
    offlineMsg: "Tryb offline — pokazano zapisane dane aptek.",
  },
  uk: {
    installBtn: "Встановити додаток",
    iosBtn: "На екран Домів",
    iosTitle: "Встановлення на iPhone / iPad",
    iosStep1: "1. Натисніть «Поділитися» в Safari.",
    iosStep2: "2. Оберіть «На екран „Домів“».",
    close: "Закрити",
    offlineMsg: "Офлайн-режим — показано збережені дані аптек.",
  },
  ro: {
    installBtn: "Instalează aplicația",
    iosBtn: "Pe ecranul principal",
    iosTitle: "Instalare pe iPhone / iPad",
    iosStep1: "1. Apasă butonul Share din Safari.",
    iosStep2: "2. Alege 'Add to Home Screen'.",
    close: "Închide",
    offlineMsg: "Mod offline — se afișează datele salvate.",
  },
  it: {
    installBtn: "Installa app",
    iosBtn: "Aggiungi a Home",
    iosTitle: "Installa su iPhone / iPad",
    iosStep1: "1. Tocca l'icona Condividi su Safari.",
    iosStep2: "2. Tocca 'Aggiungi a Home'.",
    close: "Chiudi",
    offlineMsg: "Modalità offline — dati salvati visualizzati.",
  },
  es: {
    installBtn: "Instalar app",
    iosBtn: "Añadir a inicio",
    iosTitle: "Instalar en iPhone / iPad",
    iosStep1: "1. Pulsa Compartir en Safari.",
    iosStep2: "2. Elige 'Añadir a pantalla de inicio'.",
    close: "Cerrar",
    offlineMsg: "Modo sin conexión — datos guardados en caché.",
  },
  zh: {
    installBtn: "安装应用",
    iosBtn: "添加到主屏幕",
    iosTitle: "在 iPhone / iPad 上安装",
    iosStep1: "1. 点击 Safari 底部的分享图标。",
    iosStep2: "2. 选择“添加到主屏幕”。",
    close: "关闭",
    offlineMsg: "离线模式 — 显示已缓存的值班药店数据。",
  },
  ka: {
    installBtn: "აპის დაყენება",
    iosBtn: "მთავარ ეკრანზე",
    iosTitle: "დაყენება iPhone / iPad-ზე",
    iosStep1: "1. დააჭირეთ გაზიარების ღილაკს Safari-ში.",
    iosStep2: "2. აირჩიეთ 'Add to Home Screen'.",
    close: "დახურვა",
    offlineMsg: "ოფლაინ რეჟიმი — ნაჩვენებია შენახული მონაცემები.",
  },
};

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isCapacitorNative =
      typeof window !== "undefined" &&
      Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
    const isStandalone =
      isCapacitorNative ||
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { lang } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const labels = PWA_LABELS[lang] || PWA_LABELS.tr;

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? "px-2.5 py-1.5 text-[11px]" : "px-3 py-2 text-xs"
        }`}
      >
        <Download size={14} className="shrink-0" />
        <span>{labels.installBtn}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            compact ? "px-2.5 py-1.5 text-[11px]" : "px-3 py-2 text-xs"
          }`}
        >
          <Smartphone size={14} className="shrink-0" />
          <span>{labels.iosBtn}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-slate-900">{labels.iosTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                  aria-label={labels.close}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
                <p>{labels.iosStep1}</p>
                <p>{labels.iosStep2}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-red-600 hover:bg-red-700 py-2.5 text-sm font-black text-white cursor-pointer"
              >
                {labels.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const { lang } = useLanguage();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  if (isOnline) return null;

  const labels = PWA_LABELS[lang] || PWA_LABELS.tr;

  return (
    <div className="fixed bottom-16 sm:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xl border border-amber-400">
      <WifiOff size={15} className="shrink-0" />
      <span>{labels.offlineMsg}</span>
    </div>
  );
}
