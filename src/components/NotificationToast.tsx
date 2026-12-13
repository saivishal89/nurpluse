import { Bell, X } from 'lucide-react';
import { AppNotification } from '../types';

interface NotificationToastProps {
  toast: AppNotification | null;
  onDismiss: () => void;
}

export function NotificationToast({ toast, onDismiss }: NotificationToastProps) {
  if (!toast) return null;

  return (
    <div className="no-print fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm glass-card rounded-2xl p-4 border-[#ff5708]/40 shadow-2xl flex items-start gap-3">
      <div className="w-8 h-8 rounded-xl bg-[#ff5708]/20 text-[#ff5708] flex items-center justify-center shrink-0">
        <Bell className="w-4 h-4" />
      </div>
      <div className="flex-1 text-xs">
        <div className="font-bold text-white">{toast.title}</div>
        <div className="text-slate-300 mt-0.5">{toast.body}</div>
      </div>
      <button onClick={onDismiss} className="text-slate-400 hover:text-white">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
