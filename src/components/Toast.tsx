import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed left-1/2 top-3 z-50 flex w-[calc(100%-24px)] max-w-[430px] -translate-x-1/2 flex-col gap-2 pt-[env(safe-area-inset-top)]">
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'warning'
            ? AlertCircle
            : Info;
        const iconColor =
          toast.variant === 'success'
            ? 'text-emerald-500'
            : toast.variant === 'warning'
            ? 'text-amber-500'
            : 'text-[#7C4DFF]';

        return (
          <button
            key={toast.id}
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="glass-dock pointer-events-auto flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold shadow-lg transition-all"
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
            <span className="flex-1 leading-snug">{toast.text}</span>
          </button>
        );
      })}
    </div>
  );
};
