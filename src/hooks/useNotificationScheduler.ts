import { useEffect, useRef } from 'react';
import { AppNotification, NotificationSettings, WaterReminder } from '../types';
import { getLocalDateKey } from '../utils/date';
import { dispatchBrowserNotification } from '../utils/notifications';
import { soundEngine } from '../utils/sound';

export function useNotificationScheduler(
  settings: NotificationSettings,
  onTriggerNotification: (notification: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => void,
  waterReminders: WaterReminder[] = []
) {
  const lastFiredRef = useRef<Record<string, string>>({});

  useEffect(() => {
    if (!settings.enabled) return;

    const checkSchedule = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dateKey = getLocalDateKey(now);

      const fireOncePerMinute = (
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
          fireOncePerMinute(
            'breakfast',
            'Breakfast Fuel Reminder',
            'Time to log your morning meal and hit your protein start.',
            'meal'
          );
        }
        if (hhmm === settings.lunchTime) {
          fireOncePerMinute(
            'lunch',
            'Lunch Check-In',
            'Keep your afternoon energy steady—log your lunch macros.',
            'meal'
          );
        }
        if (hhmm === settings.dinnerTime) {
          fireOncePerMinute(
            'dinner',
            'Dinner Balance',
            'Review your remaining macros before dinner.',
            'meal'
          );
        }
      }

      if (settings.workoutReminders && hhmm === settings.workoutTime) {
        fireOncePerMinute(
          'workout',
          'Workout Window Open',
          'Your scheduled training session is up. Let’s get moving!',
          'workout'
        );
      }

      if (settings.hydrationReminders) {
        for (const wr of waterReminders) {
          if (wr.enabled && hhmm === wr.time) {
            fireOncePerMinute(
              `water-${wr.id}`,
              wr.label || 'Hydration Reminder',
              'Drink a 250 ml glass of water to stay on pace for your daily goal.',
              'hydration'
            );
          }
        }
      }
    };

    checkSchedule();
    const interval = window.setInterval(checkSchedule, 20000);
    return () => window.clearInterval(interval);
  }, [settings, waterReminders, onTriggerNotification]);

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
