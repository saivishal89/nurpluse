import { useState } from 'react';
import { Bell, BellRing, CheckCheck, Droplets, Dumbbell, Utensils, Volume2, X } from 'lucide-react';
import { AppNotification, NotificationSettings } from '../types';
import {
  AppNotificationPermission,
  getNotificationPermissionStatus,
  requestBrowserNotificationPermission
} from '../utils/notifications';

interface NotificationModalProps {
  notifications: AppNotification[];
  settings: NotificationSettings;
  onUpdateSettings: (next: NotificationSettings) => void;
  onSendTestNotification?: () => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

export function NotificationModal({
  notifications,
  settings,
  onUpdateSettings,
  onSendTestNotification,
  onMarkAllRead,
  onClose
}: NotificationModalProps) {
  const [permStatus, setPermStatus] = useState<AppNotificationPermission>(() =>
    getNotificationPermissionStatus()
  );
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const enableAlerts = async () => {
    const result = await requestBrowserNotificationPermission();
    setPermStatus(result);
    if (result === 'granted') {
      setStatusNote('System notifications enabled! Tap "Send Test Alert" to try it.');
    } else if (result === 'denied') {
      setStatusNote('System notification permission blocked — enable it in App/Browser Settings. In-app reminders & audio still work.');
    } else {
      setStatusNote('Device popups unavailable here — in-app toast & audio alerts will still fire.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      <div className="glass-card rounded-t-[28px] sm:rounded-[28px] w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4">
        <div className="w-12 h-1.5 rounded-full bg-slate-300 mx-auto sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            Notifications &amp; Reminders
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full neu-btn-soft text-slate-500 hover:text-slate-800"
            aria-label="Close notifications"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Permission + Test Banner */}
        <div className="inset-surface rounded-2xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700">Alert Status:</span>
              <span
                className={`px-2 py-0.5 rounded-full font-semibold ${
                  permStatus === 'granted'
                    ? 'bg-emerald-100 text-emerald-700'
                    : permStatus === 'denied'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-amber-100 text-amber-700'
                }`}
              >
                {permStatus === 'granted'
                  ? 'Active'
                  : permStatus === 'denied'
                    ? 'Blocked'
                    : permStatus === 'default'
                      ? 'Permission Needed'
                      : 'In-App Only'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {permStatus !== 'granted' && (
                <button
                  type="button"
                  onClick={enableAlerts}
                  className="px-3 py-1 rounded-full neu-btn-primary text-[11px] font-semibold"
                >
                  Allow Notifications
                </button>
              )}
              {onSendTestNotification && (
                <button
                  type="button"
                  onClick={() => {
                    onSendTestNotification();
                    setStatusNote('Test alert sent!');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full neu-btn-soft text-[11px] font-semibold text-blue-600"
                >
                  <BellRing className="w-3 h-3" />
                  Send Test Alert
                </button>
              )}
            </div>
          </div>

          {statusNote && (
            <p className="text-[11px] text-slate-600 leading-snug">{statusNote}</p>
          )}
        </div>

        {/* Controls */}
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
            <span className="text-xs sm:text-sm text-slate-700 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-blue-600" />
              Audio Chime &amp; Feedback
            </span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => onUpdateSettings({ ...settings, soundEnabled: e.target.checked })}
              className="accent-blue-600 w-4 h-4"
            />
          </div>

          <div className="pt-2 border-t border-slate-200/80 grid grid-cols-3 gap-1.5 sm:gap-2 text-xs">
            <label className="flex items-center justify-between gap-1 px-2.5 py-2 rounded-xl bg-white/70 cursor-pointer min-w-0">
              <span className="flex items-center gap-1 font-semibold text-slate-700 truncate">
                <Utensils className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">Meals</span>
              </span>
              <input
                type="checkbox"
                checked={settings.mealReminders}
                onChange={(e) => onUpdateSettings({ ...settings, mealReminders: e.target.checked })}
                className="accent-blue-600 w-3.5 h-3.5 shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 px-2.5 py-2 rounded-xl bg-white/70 cursor-pointer min-w-0">
              <span className="flex items-center gap-1 font-semibold text-slate-700 truncate">
                <Droplets className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                <span className="truncate">Water</span>
              </span>
              <input
                type="checkbox"
                checked={settings.hydrationReminders}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, hydrationReminders: e.target.checked })
                }
                className="accent-blue-600 w-3.5 h-3.5 shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 px-2.5 py-2 rounded-xl bg-white/70 cursor-pointer min-w-0">
              <span className="flex items-center gap-1 font-semibold text-slate-700 truncate">
                <Dumbbell className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate">Workout</span>
              </span>
              <input
                type="checkbox"
                checked={settings.workoutReminders}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, workoutReminders: e.target.checked })
                }
                className="accent-blue-600 w-3.5 h-3.5 shrink-0"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
            <div>
              <label className="text-slate-500 font-medium block mb-1">Breakfast</label>
              <input
                type="time"
                value={settings.breakfastTime}
                onChange={(e) => onUpdateSettings({ ...settings, breakfastTime: e.target.value })}
                className="w-full h-9 px-3 rounded-xl neu-input font-mono-num"
              />
            </div>
            <div>
              <label className="text-slate-500 font-medium block mb-1">Lunch</label>
              <input
                type="time"
                value={settings.lunchTime}
                onChange={(e) => onUpdateSettings({ ...settings, lunchTime: e.target.value })}
                className="w-full h-9 px-3 rounded-xl neu-input font-mono-num"
              />
            </div>
            <div>
              <label className="text-slate-500 font-medium block mb-1">Dinner</label>
              <input
                type="time"
                value={settings.dinnerTime}
                onChange={(e) => onUpdateSettings({ ...settings, dinnerTime: e.target.value })}
                className="w-full h-9 px-3 rounded-xl neu-input font-mono-num"
              />
            </div>
            <div>
              <label className="text-slate-500 font-medium block mb-1">Workout</label>
              <input
                type="time"
                value={settings.workoutTime}
                onChange={(e) => onUpdateSettings({ ...settings, workoutTime: e.target.value })}
                className="w-full h-9 px-3 rounded-xl neu-input font-mono-num"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 text-xs">
            <span className="text-slate-600 font-medium">Water Check Interval</span>
            <select
              value={settings.hydrationIntervalMinutes}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  settingsVersion: 2,
                  hydrationIntervalMinutes: Number(e.target.value)
                })
              }
              className="h-9 px-3 rounded-xl neu-input font-mono-num font-semibold text-slate-800"
            >
              <option value={3}>Every 3 min</option>
              <option value={5}>Every 5 min</option>
              <option value={10}>Every 10 min</option>
              <option value={15}>Every 15 min</option>
              <option value={30}>Every 30 min</option>
              <option value={60}>Every 60 min</option>
              <option value={90}>Every 90 min</option>
              <option value={120}>Every 2 hours</option>
            </select>
          </div>
        </div>

        {/* Inbox */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">
              Recent Alerts ({notifications.length})
            </span>
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="inset-surface rounded-2xl p-4 text-center text-xs text-slate-500">
              No notifications yet. Tap &ldquo;Send Test Alert&rdquo; above to preview alerts.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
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
