import { AppNotification, NotificationSettings } from '../types';

export const NOTIFICATION_SETTINGS_KEY = 'nutripulse_notification_settings';
export const NOTIFICATIONS_LIST_KEY = 'nutripulse_notifications';

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: true,
  soundEnabled: true,
  mealReminders: true,
  hydrationReminders: true,
  workoutReminders: true,
  breakfastTime: '08:30',
  lunchTime: '13:00',
  dinnerTime: '20:00',
  workoutTime: '18:00',
  hydrationIntervalMinutes: 90
};

interface AndroidNotificationBridge {
  isAvailable?: () => boolean;
  hasPermission?: () => boolean;
  requestPermission?: () => void;
  showNotification?: (title: string, body: string) => boolean;
}

function getAndroidBridge(): AndroidNotificationBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = (window as unknown as { NutriPulseAndroid?: AndroidNotificationBridge })
    .NutriPulseAndroid;
  return bridge?.isAvailable?.() ? bridge : null;
}

export function isAndroidNativeNotifications(): boolean {
  return Boolean(getAndroidBridge());
}

export function loadNotificationSettings(): NotificationSettings {
  try {
    const raw = localStorage.getItem(NOTIFICATION_SETTINGS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
    return { ...DEFAULT_NOTIFICATION_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

export function saveNotificationSettings(settings: NotificationSettings): void {
  try {
    localStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage failures
  }
}

export function loadNotifications(): AppNotification[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_LIST_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveNotifications(items: AppNotification[]): void {
  try {
    localStorage.setItem(NOTIFICATIONS_LIST_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // Ignore storage failures
  }
}

export type AppNotificationPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermissionStatus(): AppNotificationPermission {
  const androidBridge = getAndroidBridge();
  if (androidBridge) {
    return androidBridge.hasPermission?.() ? 'granted' : 'default';
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<AppNotificationPermission> {
  const androidBridge = getAndroidBridge();
  if (androidBridge) {
    if (androidBridge.hasPermission?.()) return 'granted';
    return new Promise<AppNotificationPermission>((resolve) => {
      let settled = false;
      const done = (granted: boolean) => {
        if (settled) return;
        settled = true;
        resolve(granted ? 'granted' : 'denied');
      };
      const handler = (ev: Event) => {
        const detail = (ev as CustomEvent<{ granted?: boolean }>).detail;
        window.removeEventListener('nutripulse-notif-permission', handler);
        done(Boolean(detail?.granted));
      };
      window.addEventListener('nutripulse-notif-permission', handler);
      androidBridge.requestPermission?.();
      window.setTimeout(() => {
        window.removeEventListener('nutripulse-notif-permission', handler);
        done(Boolean(androidBridge.hasPermission?.()));
      }, 8000);
    });
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function dispatchBrowserNotification(title: string, body: string): boolean {
  const androidBridge = getAndroidBridge();
  if (androidBridge) {
    return Boolean(androidBridge.showNotification?.(title, body));
  }

  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body, icon: '/pwa-192x192.png' });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
