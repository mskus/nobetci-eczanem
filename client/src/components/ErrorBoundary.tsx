import { cn } from "@/lib/utils";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = "Beklenmeyen bir hata oluştu. Sayfayı yenileyerek tekrar deneyebilirsiniz.";
      const rawMsg = this.state.error?.message || "";
      if (rawMsg.startsWith("{") && rawMsg.includes('"operationType"')) {
        friendlyMessage =
          "Veritabanı işlemi sırasında yetki veya bağlantı hatası oluştu. Lütfen yönetici oturumunuzu kontrol edip tekrar deneyin.";
      }

      return (
        <div className="flex items-center justify-center min-h-screen p-8 bg-background">
          <div className="flex flex-col items-center w-full max-w-lg p-8 bg-white rounded-3xl border border-slate-200 shadow-lg text-center">
            <AlertTriangle
              size={48}
              className="text-red-600 mb-4 flex-shrink-0"
            />

            <h2 className="text-xl font-black text-gray-900 mb-2">Bir Sorun Oluştu</h2>
            <p className="text-sm text-gray-600 mb-6 leading-relaxed">{friendlyMessage}</p>

            <button
              onClick={() => window.location.reload()}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm",
                "bg-red-600 text-white hover:bg-red-700 cursor-pointer transition-colors"
              )}
            >
              <RotateCcw size={16} />
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
