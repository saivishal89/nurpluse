import { useState } from 'react';
import { Bell, BellRing, CheckCircle2, Clock, Droplets, Plus, RotateCcw } from 'lucide-react';
import { NotificationSettings, WaterLog, WaterReminder } from '../types';
import { NumericInput } from './NumericInput';

interface WaterTrackerProps {
  waterLog: WaterLog;
  waterTargetMl: number;
  reminders: WaterReminder[];
  notificationSettings?: NotificationSettings;
  onUpdateNotificationSettings?: (next: NotificationSettings) => void;
  onTestWaterNotification?: () => void;
  onAddWater: (amountMl: number) => void;
  onResetWater: () => void;
  onToggleReminder: (id: string) => void;
  onOpenNotifications?: () => void;
}

const GLASS_ML = 250;
const INTERVAL_OPTIONS = [3, 5, 10, 15, 30, 60];

export function WaterTracker({
  waterLog,
  waterTargetMl,
  reminders,
  notificationSettings,
  onUpdateNotificationSettings,
  onTestWaterNotification,
  onAddWater,
  onResetWater,
  onToggleReminder,
  onOpenNotifications
}: WaterTrackerProps) {
  const [customMl, setCustomMl] = useState(350);
  const totalGlasses = Math.max(8, Math.ceil(waterTargetMl / GLASS_ML));
  const filledGlasses = Math.floor(waterLog.consumedMl / GLASS_ML);
  const pct = Math.min(100, Math.round((waterLog.consumedMl / Math.max(waterTargetMl, 1)) * 100));

  const remainingMl = Math.max(0, waterTargetMl - waterLog.consumedMl);
  const recurringActive = Boolean(
    notificationSettings?.enabled && notificationSettings?.hydrationReminders
  );
  const intervalMinutes = notificationSettings?.hydrationIntervalMinutes ?? 3;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="glass-card rounded-[28px] p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold font-mono-num text-slate-900">
              {waterLog.consumedMl.toLocaleString()} ml
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {remainingMl > 0
                ? `${remainingMl.toLocaleString()} ml remaining to reach ${(waterTargetMl / 1000).toFixed(2)} L goal`
                : `Daily goal reached (${waterTargetMl.toLocaleString()} ml)!`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1 rounded-full neu-btn-primary text-xs font-mono-num font-bold inline-flex items-center justify-center">
              {pct}%
            </span>
            <button
              type="button"
              onClick={onResetWater}
              title="Reset today's hydration"
              aria-label="Reset today's hydration"
              className="w-9 h-9 rounded-full neu-btn-soft text-slate-500 hover:text-slate-800 inline-flex items-center justify-center transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-3 rounded-full inset-surface p-0.5 overflow-hidden">
          <div
            className="h-full rounded-full bar-protein transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Interactive 250 ml Glass Grid */}
        <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-10 gap-2 sm:gap-2.5">
          {Array.from({ length: totalGlasses }).map((_, idx) => {
            const filled = idx < filledGlasses;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onAddWater(GLASS_ML)}
                className={`py-3 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-all ${
                  filled
                    ? 'neu-btn-primary text-white'
                    : 'inset-surface text-slate-500 hover:text-blue-600'
                }`}
              >
                <Droplets className={`w-4 h-4 ${filled ? 'fill-white/30' : ''}`} />
                <span className="text-[10px] font-mono-num font-semibold">250</span>
              </button>
            );
          })}
        </div>

        {/* Aligned Quick Presets + Custom Add Row */}
        <div className="space-y-2.5 pt-3 border-t border-slate-200/70">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onAddWater(150)}
              className="h-10 neu-btn-soft rounded-2xl font-mono-num text-xs font-semibold text-slate-700 inline-flex items-center justify-center"
            >
              +150 ml
            </button>
            <button
              type="button"
              onClick={() => onAddWater(250)}
              className="h-10 neu-btn-primary rounded-2xl font-mono-num text-xs font-semibold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              250 ml
            </button>
            <button
              type="button"
              onClick={() => onAddWater(500)}
              className="h-10 neu-btn-soft rounded-2xl font-mono-num text-xs font-semibold text-slate-700 inline-flex items-center justify-center"
            >
              +500 ml
            </button>
          </div>

          <div className="flex items-center gap-2">
            <NumericInput
              min={50}
              max={2000}
              value={customMl}
              fallback={250}
              onValueChange={setCustomMl}
              className="h-10 flex-1 min-w-0 px-4 rounded-2xl neu-input text-xs font-mono-num font-semibold"
              aria-label="Custom water amount in ml"
            />
            <button
              type="button"
              onClick={() => onAddWater(customMl)}
              className="h-10 px-5 rounded-2xl neu-btn-soft text-xs font-semibold text-blue-600 inline-flex items-center justify-center shrink-0"
            >
              Add ml
            </button>
          </div>
        </div>
      </div>

      {/* Scheduled & Recurring Hydration Reminders */}
      <div className="glass-card rounded-[28px] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-slate-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-600" />
            Smart Hydration Alerts
          </h2>
          <div className="flex items-center gap-2">
            {onTestWaterNotification && (
              <button
                type="button"
                onClick={onTestWaterNotification}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full neu-btn-soft text-[11px] font-semibold text-blue-600"
              >
                <BellRing className="w-3 h-3" />
                Test Alert
              </button>
            )}
            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                className="px-3 py-1.5 rounded-full neu-btn-soft text-[11px] font-semibold text-slate-700"
              >
                All Settings
              </button>
            )}
          </div>
        </div>

        {/* Recurring Interval Selector + Goal Completion Alert Status */}
        {notificationSettings && onUpdateNotificationSettings && (
          <div className="inset-surface rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    Repeat Every {intervalMinutes} min
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Includes automatic &ldquo;Goal Completed&rdquo; alert at 100%
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateNotificationSettings({
                    ...notificationSettings,
                    enabled: true,
                    hydrationReminders: !recurringActive
                  })
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all ${
                  recurringActive ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-600'
                }`}
              >
                {recurringActive ? 'Active' : 'Paused'}
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {INTERVAL_OPTIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() =>
                    onUpdateNotificationSettings({
                      ...notificationSettings,
                      settingsVersion: 2,
                      enabled: true,
                      hydrationReminders: true,
                      hydrationIntervalMinutes: mins
                    })
                  }
                  className={`py-2 rounded-xl text-[11px] font-mono-num font-semibold transition-all ${
                    intervalMinutes === mins && recurringActive
                      ? 'neu-btn-primary text-white'
                      : 'neu-btn-soft text-slate-700'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>

            <div
              className={`rounded-xl px-3 py-2 text-[11px] font-medium ${
                remainingMl === 0
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-white/75 text-slate-600'
              }`}
            >
              {remainingMl === 0
                ? 'Hydration target completed today! Recurring reminders pause automatically until you reset or a new day starts.'
                : recurringActive
                  ? `Reminding every ${intervalMinutes} min until you reach ${(waterTargetMl / 1000).toFixed(2)} L.`
                  : 'Tap Active above to resume recurring water reminders.'}
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-2.5 sm:gap-3">
          {reminders.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onToggleReminder(r.id)}
              className={`flex items-center justify-between p-3.5 sm:p-4 rounded-2xl text-left transition-all ${
                r.enabled ? 'neu-btn-soft' : 'inset-surface text-slate-400'
              }`}
            >
              <div>
                <div className="font-mono-num text-sm font-bold text-slate-900">{r.time}</div>
                <div className="text-xs text-slate-500">{r.label}</div>
              </div>
              <CheckCircle2
                className={`w-5 h-5 shrink-0 ${r.enabled ? 'text-blue-600' : 'text-slate-300'}`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
