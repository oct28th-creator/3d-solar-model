import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export default function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-18 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const tone =
          toast.type === 'success'
            ? {
                box: 'bg-slate-900/95 border-emerald-500/40 text-emerald-200',
                icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
              }
            : toast.type === 'error'
              ? {
                  box: 'bg-slate-900/95 border-red-500/45 text-red-200',
                  icon: <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />,
                }
              : toast.type === 'warning'
                ? {
                    box: 'bg-slate-900/95 border-amber-500/45 text-amber-200',
                    icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
                  }
                : {
                    box: 'bg-slate-900/95 border-cyan-500/40 text-cyan-100',
                    icon: <Info className="w-4 h-4 text-cyan-400 shrink-0" />,
                  };

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-2xl backdrop-blur-md text-xs leading-relaxed toast-enter ${tone.box}`}
          >
            <div className="mt-0.5">{tone.icon}</div>
            <span className="flex-1">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="关闭提示"
              className="text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0 mt-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
