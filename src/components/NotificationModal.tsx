import { Bell, CheckCheck, Volume2, X } from 'lucide-react';
import { AppNotification, NotificationSettings } from '../types';
import { requestBrowserNotificationPermission } from '../utils/notifications';

interface NotificationModalProps {
  notifications: AppNotification[];
  settings: NotificationSettings;
  onUpdateSettings: (next: NotificationSettings) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

export function NotificationModal({
  notifications,
  settings,
  onUpdateSettings,
  onMarkAllRead,
  onClose
}: NotificationModalProps) {
  const enableBrowserAlerts = async () => {
    await requestBrowserNotificationPermission();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card rounded-[28px] w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            Notifications & Reminders
          </h2>
          <button onClick={onClose} className="p-2 rounded-full neu-btn-soft text-slate-500 hover:text-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Settings */}
        <div className="inset-surface rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-800 font-semibold">Enable Smart Reminders</span>
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => onUpdateSettings({ ...settings, enabled: e.target.checked })}
              className="accent-blue-600 w-4 h-4"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-700 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-blue-600" />
              Web Audio Sound Effects
            </span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => onUpdateSettings({ ...settings, soundEnabled: e.target.checked })}
              className="accent-blue-600 w-4 h-4"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/80 text-xs">
            <div>
              <label className="text-slate-500 font-medium block mb-1">Breakfast</label>
              <input
                type="time"
                value={settings.breakfastTime}
                onChange={(e) => onUpdateSettings({ ...settings, breakfastTime: e.target.value })}
                className="w-full px-3 py-1.5 rounded-xl neu-input font-mono-num"
              />
            </div>
            <div>
              <label className="text-slate-500 font-medium block mb-1">Workout</label>
              <input
                type="time"
                value={settings.workoutTime}
                onChange={(e) => onUpdateSettings({ ...settings, workoutTime: e.target.value })}
                className="w-full px-3 py-1.5 rounded-xl neu-input font-mono-num"
              />
            </div>
          </div>
          <button
            onClick={enableBrowserAlerts}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Grant Browser Push Notification Permission
          </button>
        </div>

        {/* Inbox */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Recent Alerts</span>
            <button
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="inset-surface rounded-2xl p-4 text-center text-xs text-slate-500">
              No notifications yet.
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-2xl text-xs ${
                    n.read
                      ? 'inset-surface text-slate-500'
                      : 'neu-btn-soft text-slate-800 border-l-4 border-l-blue-600'
                  }`}
                >
                  <div className="font-bold">{n.title}</div>
                  <div className="mt-0.5 opacity-85">{n.body}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
