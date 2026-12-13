import { useEffect, useRef } from 'react';
import { AppNotification, NotificationSettings } from '../types';
import { dispatchBrowserNotification } from '../utils/notifications';
import { soundEngine } from '../utils/sound';

export function useNotificationScheduler(
  settings: NotificationSettings,
  onTriggerNotification: (notification: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => void
) {
  const lastFiredRef = useRef<Record<string, string>>({});

  useEffect(() => {
    if (!settings.enabled) return;

    const checkSchedule = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dateKey = now.toISOString().split('T')[0];

      const fireOncePerDay = (
        key: string,
        title: string,
        body: string,
        type: AppNotification['type']
      ) => {
        const token = `${dateKey}-${hhmm}`;
        if (lastFiredRef.current[key] === token) return;
        lastFiredRef.current[key] = token;
        if (settings.soundEnabled) soundEngine.playNotification();
        dispatchBrowserNotification(title, body);
        onTriggerNotification({ title, body, type });
      };

      if (settings.mealReminders) {
        if (hhmm === settings.breakfastTime) {
          fireOncePerDay('breakfast', 'Breakfast Fuel Reminder', 'Time to log your morning meal and hit your protein start.', 'meal');
        } else if (hhmm === settings.lunchTime) {
          fireOncePerDay('lunch', 'Lunch Check-In', 'Keep your afternoon energy steady—log your lunch macros.', 'meal');
        } else if (hhmm === settings.dinnerTime) {
          fireOncePerDay('dinner', 'Dinner Balance', 'Review your remaining macros before dinner.', 'meal');
        }
      }

      if (settings.workoutReminders && hhmm === settings.workoutTime) {
        fireOncePerDay('workout', 'Workout Window Open', 'Your scheduled training session is up. Let’s get moving!', 'workout');
      }
    };

    const interval = window.setInterval(checkSchedule, 30000);
    return () => window.clearInterval(interval);
  }, [settings, onTriggerNotification]);

  useEffect(() => {
    if (!settings.enabled || !settings.hydrationReminders) return;
    const ms = Math.max(15, settings.hydrationIntervalMinutes) * 60 * 1000;
    const timer = window.setInterval(() => {
      const title = 'Hydration Check';
      const body = 'Drink a 250 ml glass of water to stay on pace for your daily goal.';
      if (settings.soundEnabled) soundEngine.playWater();
      dispatchBrowserNotification(title, body);
      onTriggerNotification({ title, body, type: 'hydration' });
    }, ms);

    return () => window.clearInterval(timer);
  }, [
    settings.enabled,
    settings.hydrationReminders,
    settings.hydrationIntervalMinutes,
    settings.soundEnabled,
    onTriggerNotification
  ]);
}
