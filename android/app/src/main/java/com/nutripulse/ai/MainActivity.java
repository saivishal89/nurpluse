package com.nutripulse.ai;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String NOTIFICATION_CHANNEL_ID = "nutripulse_reminders";
    private static final int NOTIFICATION_PERM_REQUEST_CODE = 1001;
    private static final String POST_NOTIFICATIONS_PERMISSION = "android.permission.POST_NOTIFICATIONS";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        final int bgColor = Color.parseColor("#EBF0F7");
        View decorView = getWindow().getDecorView();
        decorView.setBackgroundColor(bgColor);

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), decorView);
        if (controller != null) {
            controller.setAppearanceLightStatusBars(true);
            controller.setAppearanceLightNavigationBars(true);
        }

        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setBackgroundColor(bgColor);
            ViewCompat.setOnApplyWindowInsetsListener(contentView, (v, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(contentView);
        }

        createNotificationChannel();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new NutriPulseAndroidBridge(), "NutriPulseAndroid");
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                NOTIFICATION_CHANNEL_ID,
                "NutriPulse Reminders",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Meal, hydration, workout, and milestone reminders");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private boolean hasNotificationPermissionInternal() {
        if (Build.VERSION.SDK_INT < 33) {
            return true;
        }
        return ContextCompat.checkSelfPermission(this, POST_NOTIFICATIONS_PERMISSION)
            == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(
        int requestCode,
        @NonNull String[] permissions,
        @NonNull int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == NOTIFICATION_PERM_REQUEST_CODE && getBridge() != null) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            getBridge().eval(
                "window.dispatchEvent(new CustomEvent('nutripulse-notif-permission', { detail: { granted: "
                    + granted
                    + " } }));",
                null
            );
        }
    }

    private class NutriPulseAndroidBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public boolean hasPermission() {
            return hasNotificationPermissionInternal();
        }

        @JavascriptInterface
        public void requestPermission() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && !hasNotificationPermissionInternal()) {
                    ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[] { POST_NOTIFICATIONS_PERMISSION },
                        NOTIFICATION_PERM_REQUEST_CODE
                    );
                } else if (getBridge() != null) {
                    getBridge().eval(
                        "window.dispatchEvent(new CustomEvent('nutripulse-notif-permission', { detail: { granted: true } }));",
                        null
                    );
                }
            });
        }

        @JavascriptInterface
        public boolean showNotification(String title, String body) {
            if (!hasNotificationPermissionInternal()) {
                return false;
            }
            int notificationId = (int) (System.currentTimeMillis() & 0x7fffffff);
            return HydrationReminderReceiver.postSystemNotification(
                MainActivity.this,
                title,
                body,
                notificationId
            );
        }

        @JavascriptInterface
        public boolean showHydrationReminder(String title, String body, int intervalMinutes) {
            if (!hasNotificationPermissionInternal()) {
                return false;
            }
            int safeInterval = Math.max(1, intervalMinutes);
            long intervalMs = safeInterval * 60_000L;
            SharedPreferences prefs = getSharedPreferences(
                HydrationReminderReceiver.PREFS_NAME,
                MODE_PRIVATE
            );
            long now = System.currentTimeMillis();
            long lastFired = prefs.getLong("last_fired_ms", 0L);
            if (now - lastFired < Math.max(30_000L, intervalMs - 15_000L)) {
                return false;
            }

            boolean shown = HydrationReminderReceiver.postSystemNotification(
                MainActivity.this,
                title,
                body,
                4402
            );
            if (shown) {
                prefs.edit().putLong("last_fired_ms", now).apply();
                if (prefs.getBoolean("enabled", false)) {
                    HydrationReminderReceiver.scheduleNext(MainActivity.this, intervalMs);
                }
            }
            return shown;
        }

        @JavascriptInterface
        public void syncHydrationSchedule(
            boolean enabled,
            int intervalMinutes,
            int consumedMl,
            int targetMl
        ) {
            int safeInterval = Math.max(1, Math.min(180, intervalMinutes));
            SharedPreferences prefs = getSharedPreferences(
                HydrationReminderReceiver.PREFS_NAME,
                MODE_PRIVATE
            );
            int prevInterval = prefs.getInt("interval_minutes", -1);
            boolean wasActive = prefs.getBoolean("alarm_active", false);

            prefs.edit()
                .putBoolean("enabled", enabled)
                .putInt("interval_minutes", safeInterval)
                .putInt("consumed_ml", Math.max(0, consumedMl))
                .putInt("target_ml", Math.max(250, targetMl))
                .apply();

            if (!enabled || consumedMl >= targetMl) {
                HydrationReminderReceiver.cancel(MainActivity.this);
                return;
            }

            if (!wasActive || prevInterval != safeInterval) {
                HydrationReminderReceiver.scheduleNext(MainActivity.this, safeInterval * 60_000L);
            }
        }
    }
}
