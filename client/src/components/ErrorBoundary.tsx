import { cn } from "@/lib/utils";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

const CRASH_STORAGE_KEY = "nobetci_last_crash";

function isTurkishUi(): boolean {
  try {
    const lang = (document.documentElement.lang || "tr").toLowerCase();
    return lang.startsWith("tr");
  } catch {
    return true;
  }
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    try {
      const payload = JSON.stringify({
        ts: new Date().toISOString(),
        name: String(error?.name || "Error").slice(0, 80),
        message: String(error?.message || "").slice(0, 320),
        componentStack: String(info?.componentStack || "").slice(0, 500),
        path: typeof window !== "undefined" ? window.location.pathname.slice(0, 120) : "/",
      }).slice(0, 1000);
      sessionStorage.setItem(CRASH_STORAGE_KEY, payload);
    } catch {
      // ignore storage unavailability
    }
  }

  render() {
    if (this.state.hasError) {
      const tr = isTurkishUi();
      let friendlyMessage = tr
        ? "Beklenmeyen bir hata oluştu. Sayfayı yenileyebilir veya ana sayfaya dönebilirsiniz."
        : "An unexpected error occurred. You can reload the page or return to the home screen.";
      const rawMsg = this.state.error?.message || "";
      if (rawMsg.startsWith("{") && rawMsg.includes('"operationType"')) {
        friendlyMessage = tr
          ? "Veritabanı işlemi sırasında yetki veya bağlantı hatası oluştu. Lütfen bağlantınızı kontrol edip tekrar deneyin."
          : "A permission or connection error occurred while contacting the database. Please check your connection and try again.";
      }

      return (
        <div className="flex items-center justify-center min-h-screen p-6 bg-background">
          <div className="flex flex-col items-center w-full max-w-lg p-7 bg-white rounded-3xl border border-slate-200 shadow-lg text-center">
            <AlertTriangle size={46} className="text-red-600 mb-4 flex-shrink-0" />

            <h2 className="text-xl font-black text-gray-900 mb-2">
              {tr ? "Bir Sorun Oluştu" : "Something Went Wrong"}
            </h2>
            <p className="text-sm text-gray-600 mb-6 leading-relaxed">{friendlyMessage}</p>

            <div className="flex flex-wrap items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className={cn(
                  "flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm",
                  "bg-red-600 text-white hover:bg-red-700 cursor-pointer transition-colors"
                )}
              >
                <RotateCcw size={16} />
                {tr ? "Sayfayı Yenile" : "Reload"}
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/";
                }}
                className={cn(
                  "flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm",
                  "bg-slate-100 text-slate-900 border border-slate-300 hover:bg-slate-200 cursor-pointer transition-colors"
                )}
              >
                <Home size={16} />
                {tr ? "Ana Sayfaya Dön" : "Go Home"}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
