package com.khanqahdarulfalah.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;

public class PrayerSilentReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;

        final Context appCtx = context.getApplicationContext();
        final PendingResult pendingResult = goAsync();
        PowerManager pm = (PowerManager) appCtx.getSystemService(Context.POWER_SERVICE);
        final PowerManager.WakeLock wakeLock = pm != null
            ? pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "KhanqahDarulFalah:PrayerSilentLock")
            : null;

        if (wakeLock != null) {
            try {
                wakeLock.acquire(5000L);
            } catch (Exception ignored) {
            }
        }

        boolean needsDelayedFinish = false;

        try {
            if (PrayerSilentScheduler.ACTION_MANUAL_EXIT_SILENT.equals(intent.getAction())) {
                PrayerSilentScheduler.applySilentState(appCtx, false);
                PrayerSilentScheduler.scheduleAll(appCtx);
                needsDelayedFinish = true;
            } else {
                String eventType = intent.getStringExtra(PrayerSilentScheduler.EXTRA_EVENT_TYPE);
                String slotKey = intent.getStringExtra(PrayerSilentScheduler.EXTRA_SLOT_KEY);
                String slotLabel = intent.getStringExtra(PrayerSilentScheduler.EXTRA_SLOT_LABEL);
                String windowId = intent.getStringExtra(PrayerSilentScheduler.EXTRA_WINDOW_ID);
                long endMillis = intent.getLongExtra(PrayerSilentScheduler.EXTRA_END_MILLIS, 0L);

                if ("START".equals(eventType)) {
                    if (PrayerSilentScheduler.isMasterEnabled(appCtx)
                        && PrayerSilentScheduler.hasDndPermission(appCtx)) {
                        // Start Foreground Service SYNCHRONOUSLY while BroadcastReceiver exemption is active
                        PrayerSilentScheduler.startSilentMonitorServiceWithStartAction(
                            appCtx,
                            endMillis,
                            slotKey,
                            slotLabel,
                            windowId
                        );
                        PrayerSilentScheduler.scheduleAll(appCtx);
                        needsDelayedFinish = true;
                        final long slotEndMs = endMillis;
                        final String sKey = slotKey;
                        final String sLabel = slotLabel;
                        final String sWindowId = windowId;
                        // Fallback verification pass in case OEM delayed FGS transition
                        new Handler(Looper.getMainLooper()).postDelayed(() -> {
                            try {
                                if (PrayerSilentScheduler.isMasterEnabled(appCtx)
                                    && !PrayerSilentScheduler.isCurrentlySilent(appCtx)) {
                                    SharedPreferences prefs = appCtx.getSharedPreferences(
                                        PrayerSilentScheduler.PREFS_NAME,
                                        Context.MODE_PRIVATE
                                    );
                                    if (sWindowId != null && !sWindowId.isEmpty()) {
                                        prefs.edit()
                                            .putString(PrayerSilentScheduler.KEY_LAST_ENTERED_WINDOW_ID, sWindowId)
                                            .putLong(PrayerSilentScheduler.KEY_SILENCED_UNTIL_MS, slotEndMs)
                                            .putBoolean(PrayerSilentScheduler.KEY_PENDING_END_VERIFY, false)
                                            .commit();
                                    }
                                    PrayerSilentScheduler.applySilentState(appCtx, true);
                                    PrayerSilentScheduler.startSilentMonitorService(appCtx, slotEndMs, sKey, sLabel);
                                }
                            } catch (Exception ignored) {
                            }
                        }, 700L);
                    } else {
                        PrayerSilentScheduler.scheduleAll(appCtx);
                    }
                } else if ("END".equals(eventType) || "SAFETY_END".equals(eventType)) {
                    long now = System.currentTimeMillis();
                    // Only stay silent if a DIFFERENT prayer slot (e.g. Friday Jummah past Dhuhr) extends >60s beyond this end time
                    PrayerSilentScheduler.ActiveWindowInfo otherActive =
                        PrayerSilentScheduler.getOverlappingActiveWindowExcluding(
                            appCtx,
                            now,
                            slotKey,
                            endMillis
                        );

                    if (otherActive.active && otherActive.endMillis > Math.max(now, endMillis) + 60_000L) {
                        SharedPreferences prefs = appCtx.getSharedPreferences(
                            PrayerSilentScheduler.PREFS_NAME,
                            Context.MODE_PRIVATE
                        );
                        prefs.edit()
                            .putLong(PrayerSilentScheduler.KEY_SILENCED_UNTIL_MS, otherActive.endMillis)
                            .commit();
                        PrayerSilentScheduler.startSilentMonitorService(
                            appCtx,
                            otherActive.endMillis,
                            otherActive.slotKey,
                            otherActive.slotLabel
                        );
                        PrayerSilentScheduler.scheduleAll(appCtx);
                    } else if ("SAFETY_END".equals(eventType)) {
                        PrayerSilentScheduler.completePendingEndVerification(appCtx);
                        PrayerSilentScheduler.scheduleAll(appCtx);
                    } else {
                        // Primary END trigger: stop foreground guard, restore Normal sound, schedule verification & safety backups
                        PrayerSilentScheduler.applySilentState(appCtx, false);
                        PrayerSilentScheduler.scheduleAll(appCtx);
                        needsDelayedFinish = true;
                    }
                } else {
                    PrayerSilentScheduler.reconcileAndScheduleAll(appCtx, false);
                }
            }
        } finally {
            if (needsDelayedFinish) {
                // Keep WakeLock & BroadcastReceiver alive ~1700ms so OEM DND-clearing verification passes complete
                new Handler(Looper.getMainLooper()).postDelayed(() -> {
                    try {
                        if (wakeLock != null && wakeLock.isHeld()) {
                            wakeLock.release();
                        }
                    } catch (Exception ignored) {
                    }
                    try {
                        pendingResult.finish();
                    } catch (Exception ignored) {
                    }
                }, 1700L);
            } else {
                try {
                    if (wakeLock != null && wakeLock.isHeld()) {
                        wakeLock.release();
                    }
                } catch (Exception ignored) {
                }
                try {
                    pendingResult.finish();
                } catch (Exception ignored) {
                }
            }
        }
    }
}
