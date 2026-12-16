import { useState } from 'react';
import { Droplets, Plus, RotateCcw, Bell, CheckCircle2 } from 'lucide-react';
import { WaterLog, WaterReminder } from '../types';
import { NumericInput } from './NumericInput';

interface WaterTrackerProps {
  waterLog: WaterLog;
  waterTargetMl: number;
  reminders: WaterReminder[];
  onAddWater: (amountMl: number) => void;
  onResetWater: () => void;
  onToggleReminder: (id: string) => void;
  onOpenNotifications?: () => void;
}

const GLASS_ML = 250;

export function WaterTracker({
  waterLog,
  waterTargetMl,
  reminders,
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

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="glass-card rounded-[28px] p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-mono-num text-slate-900">
              {waterLog.consumedMl.toLocaleString()} ml
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {remainingMl > 0
                ? `${remainingMl.toLocaleString()} ml remaining to reach ${(waterTargetMl / 1000).toFixed(2)} L goal`
                : `Daily goal reached (${waterTargetMl.toLocaleString()} ml)!`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full neu-btn-primary text-xs font-mono-num font-bold">
              {pct}%
            </span>
            <button
              onClick={onResetWater}
              title="Reset today's hydration"
              className="p-2.5 rounded-full neu-btn-soft text-slate-500 hover:text-slate-800 transition-all"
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

        {/* Quick Custom ml Row */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
          <button
            onClick={() => onAddWater(150)}
            className="neu-btn-soft rounded-full px-3 py-2 font-mono-num text-xs font-semibold text-slate-700"
          >
            +150 ml
          </button>
          <button
            onClick={() => onAddWater(250)}
            className="neu-btn-primary rounded-full px-3.5 py-2 font-mono-num text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            250 ml
          </button>
          <button
            onClick={() => onAddWater(500)}
            className="neu-btn-soft rounded-full px-3 py-2 font-mono-num text-xs font-semibold text-slate-700"
          >
            +500 ml
          </button>
          <div className="flex items-center gap-1.5 flex-1 min-w-[140px]">
            <NumericInput
              min={50}
              max={2000}
              value={customMl}
              fallback={250}
              onValueChange={setCustomMl}
              className="flex-1 min-w-0 px-3 py-2 rounded-full neu-input text-xs font-mono-num"
            />
            <button
              onClick={() => onAddWater(customMl)}
              className="px-3.5 py-2 rounded-full neu-btn-soft text-xs font-semibold text-blue-600 shrink-0"
            >
              Add
            </button>
          </div>
        </div>
      </div>

      {/* Scheduled Hydration Reminders */}
      <div className="glass-card rounded-[28px] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <h2 className="text-[15px] font-semibold text-slate-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-600" />
            Smart Reminders
          </h2>
          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              className="px-3 py-1 rounded-full neu-btn-soft text-[11px] font-semibold text-blue-600"
            >
              Configure Alerts
            </button>
          )}
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5 sm:gap-3">
          {reminders.map((r) => (
            <button
              key={r.id}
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
                className={`w-5 h-5 ${r.enabled ? 'text-blue-600' : 'text-slate-300'}`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
