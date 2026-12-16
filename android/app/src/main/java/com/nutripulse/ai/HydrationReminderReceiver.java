package com.nutripulse.ai;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

public class HydrationReminderReceiver extends BroadcastReceiver {
    public static final String PREFS_NAME = "nutripulse_reminders_prefs";
    public static final String CHANNEL_ID = "nutripulse_reminders";
    private static final int ALARM_REQUEST_CODE = 4401;
    private static final int HYDRATION_NOTIFICATION_ID = 4402;
    private static final String POST_NOTIFICATIONS_PERMISSION = "android.permission.POST_NOTIFICATIONS";

    @Override
    public void onReceive(Context context, Intent intent) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean("enabled", false);
        int consumedMl = prefs.getInt("consumed_ml", 0);
        int targetMl = prefs.getInt("target_ml", 2500);
        int intervalMinutes = Math.max(1, prefs.getInt("interval_minutes", 3));

        if (!enabled || consumedMl >= targetMl) {
            prefs.edit().putBoolean("alarm_active", false).apply();
            return;
        }

        long now = System.currentTimeMillis();
        long intervalMs = intervalMinutes * 60_000L;
        long lastFired = prefs.getLong("last_fired_ms", 0L);

        if (now - lastFired >= Math.max(30_000L, intervalMs - 15_000L)) {
            int remainingMl = Math.max(0, targetMl - consumedMl);
            String title = "Water Reminder";
            String body = "Drink a 250 ml glass of water (" + remainingMl + " ml left for your daily goal).";
            postSystemNotification(context, title, body, HYDRATION_NOTIFICATION_ID);
            prefs.edit().putLong("last_fired_ms", now).apply();
        }

        scheduleNext(context, intervalMs);
    }

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager == null) return;
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "NutriPulse Reminders",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Meal, hydration, workout, and milestone reminders");
            manager.createNotificationChannel(channel);
        }
    }

    public static boolean postSystemNotification(Context context, String title, String body, int notificationId) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(context, POST_NOTIFICATIONS_PERMISSION)
                != PackageManager.PERMISSION_GRANTED) {
                return false;
            }
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) {
            return false;
        }
        ensureChannel(context);

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int pendingFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent contentIntent = PendingIntent.getActivity(context, 0, launchIntent, pendingFlags);

        int iconRes = context.getApplicationInfo().icon;
        if (iconRes == 0) {
            iconRes = android.R.drawable.ic_dialog_info;
        }

        String safeTitle = (title != null && !title.isEmpty()) ? title : "NutriPulse AI";
        String safeBody = body != null ? body : "";

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(iconRes)
            .setContentTitle(safeTitle)
            .setContentText(safeBody)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(safeBody))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(contentIntent);

        manager.notify(notificationId, builder.build());
        return true;
    }

    public static void scheduleNext(Context context, long delayMs) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        PendingIntent pi = getAlarmPendingIntent(context);
        am.cancel(pi);

        long triggerAt = System.currentTimeMillis() + Math.max(60_000L, delayMs);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                }
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            }
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean("alarm_active", true)
                .apply();
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
        }
    }

    public static void cancel(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            am.cancel(getAlarmPendingIntent(context));
        }
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean("alarm_active", false)
            .apply();
    }

    private static PendingIntent getAlarmPendingIntent(Context context) {
        Intent intent = new Intent(context, HydrationReminderReceiver.class);
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;
        return PendingIntent.getBroadcast(context, ALARM_REQUEST_CODE, intent, flags);
    }
}
