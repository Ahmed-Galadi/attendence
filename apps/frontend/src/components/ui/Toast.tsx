'use client';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ToastType } from '../../hooks/useToast';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const typeConfig: Record<ToastType, { accent: string; icon: typeof Info }> = {
  success: { accent: 'text-emerald-500', icon: CheckCircle2 },
  error: { accent: 'text-red-500', icon: XCircle },
  info: { accent: 'text-primary-500', icon: Info },
};

export const ToastContainer = ({ toasts, onDismiss }: ToastContainerProps) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2.5">
      {toasts.map((toast) => {
        const { accent, icon: Icon } = typeConfig[toast.type];
        return (
          <div
            key={toast.id}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-800 shadow-elevated animate-slide-up"
          >
            <Icon className={cn('h-5 w-5 shrink-0', accent)} />
            <span>{toast.message}</span>
            <button
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="ml-2 rounded-md p-0.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
