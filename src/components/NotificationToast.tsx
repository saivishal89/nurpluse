import { Bell, X } from 'lucide-react';
import { AppNotification } from '../types';

interface NotificationToastProps {
  toast: AppNotification | null;
  onDismiss: () => void;
}

export function NotificationToast({ toast, onDismiss }: NotificationToastProps) {
  if (!toast) return null;

  return (
    <div className="no-print fixed bottom-20 md:bottom-6 inset-x-3 sm:inset-x-auto sm:right-4 sm:max-w-sm z-50 glass-card rounded-2xl p-4 flex items-start gap-3">
      <div className="w-8 h-8 rounded-xl neu-btn-primary flex items-center justify-center shrink-0">
        <Bell className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1 text-xs">
        <div className="font-bold text-slate-900">{toast.title}</div>
        <div className="text-slate-600 mt-0.5">{toast.body}</div>
      </div>
      <button onClick={onDismiss} className="text-slate-400 hover:text-slate-700">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
