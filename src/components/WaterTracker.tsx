import { useState } from 'react';
import { Droplets, Plus, RotateCcw, Bell, CheckCircle2 } from 'lucide-react';
import { WaterLog, WaterReminder } from '../types';

interface WaterTrackerProps {
  waterLog: WaterLog;
  waterTargetMl: number;
  reminders: WaterReminder[];
  onAddWater: (amountMl: number) => void;
  onResetWater: () => void;
  onToggleReminder: (id: string) => void;
}

const GLASS_ML = 250;

export function WaterTracker({
  waterLog,
  waterTargetMl,
  reminders,
  onAddWater,
  onResetWater,
  onToggleReminder
}: WaterTrackerProps) {
  const [customMl, setCustomMl] = useState(350);
  const totalGlasses = Math.max(8, Math.ceil(waterTargetMl / GLASS_ML));
  const filledGlasses = Math.floor(waterLog.consumedMl / GLASS_ML);
  const pct = Math.min(100, Math.round((waterLog.consumedMl / Math.max(waterTargetMl, 1)) * 100));

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-[28px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Droplets className="w-5 h-5 text-blue-600" />
              Hydration Tracker
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Target: <span className="font-mono-num font-semibold text-blue-600">{waterTargetMl} ml</span> ({(waterTargetMl / 1000).toFixed(2)} L)
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => onAddWater(250)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full neu-btn-primary font-semibold text-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              +250 ml Glass
            </button>
            <button
              onClick={() => onAddWater(500)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full neu-btn-soft text-blue-600 font-semibold text-sm transition-all"
            >
              +500 ml Bottle
            </button>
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
        <div className="mb-6">
          <div className="flex justify-between text-xs mb-2">
            <span className="font-mono-num text-slate-800 font-semibold">
              {waterLog.consumedMl} ml consumed
            </span>
            <span className="font-mono-num font-bold text-blue-600">{pct}%</span>
          </div>
          <div className="h-3.5 rounded-full inset-surface p-0.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* 250 ml Glass Grid */}
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-3 mb-6">
          {Array.from({ length: totalGlasses }).map((_, idx) => {
            const filled = idx < filledGlasses;
            return (
              <button
                key={idx}
                onClick={() => onAddWater(GLASS_ML)}
                className={`h-16 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all ${
                  filled
                    ? 'neu-btn-primary'
                    : 'inset-surface text-slate-400 hover:text-blue-600'
                }`}
              >
                <Droplets className={`w-4 h-4 ${filled ? 'fill-white/30' : ''}`} />
                <span className="text-[10px] font-mono-num font-semibold">250ml</span>
              </button>
            );
          })}
        </div>

        {/* Custom ml */}
        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200/80">
          <label className="text-xs text-slate-500 font-medium">Custom amount (ml):</label>
          <input
            type="number"
            min={50}
            max={2000}
            step={50}
            value={customMl}
            onChange={(e) => setCustomMl(Number(e.target.value) || 250)}
            className="w-28 px-3 py-1.5 rounded-full neu-input text-sm font-mono-num"
          />
          <button
            onClick={() => onAddWater(customMl)}
            className="px-4 py-1.5 rounded-full neu-btn-soft text-xs font-semibold text-blue-600 transition-all"
          >
            Log Custom
          </button>
        </div>
      </div>

      {/* Scheduled Hydration Reminders */}
      <div className="glass-card rounded-[28px] p-6">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-blue-600" />
          Hydration Checkpoints
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {reminders.map((r) => (
            <button
              key={r.id}
              onClick={() => onToggleReminder(r.id)}
              className={`flex items-center justify-between p-4 rounded-2xl text-left transition-all ${
                r.enabled ? 'neu-btn-soft' : 'inset-surface text-slate-400'
              }`}
            >
              <div>
                <div className="font-mono-num text-sm font-bold text-slate-800">{r.time}</div>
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
