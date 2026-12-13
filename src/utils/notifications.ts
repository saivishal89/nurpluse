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
  localStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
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
  localStorage.setItem(NOTIFICATIONS_LIST_KEY, JSON.stringify(items.slice(0, 50)));
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied';
  }
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export function dispatchBrowserNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body, icon: '/pwa-192x192.png' });
    } catch {
      // Ignore on environments restricting Notification constructor
    }
  }
}
