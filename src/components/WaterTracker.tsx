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
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Droplets className="w-5 h-5 text-[#4cd7f6]" />
              Hydration Tracker
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Target: <span className="font-mono-num text-[#4cd7f6]">{waterTargetMl} ml</span> ({(waterTargetMl / 1000).toFixed(2)} L)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onAddWater(250)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4cd7f6] text-[#090d16] font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" />
              +250 ml Glass
            </button>
            <button
              onClick={() => onAddWater(500)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#4cd7f6]/15 border border-[#4cd7f6]/30 text-[#4cd7f6] font-medium text-sm hover:bg-[#4cd7f6]/25 transition-colors"
            >
              +500 ml Bottle
            </button>
            <button
              onClick={onResetWater}
              title="Reset today's hydration"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex justify-between text-xs mb-2">
            <span className="font-mono-num text-white font-semibold">
              {waterLog.consumedMl} ml consumed
            </span>
            <span className="font-mono-num text-[#4cd7f6]">{pct}%</span>
          </div>
          <div className="h-3 rounded-full bg-[#0a0e17] overflow-hidden border border-white/5">
            <div
              className="h-full bg-gradient-to-r from-[#06b6d4] to-[#4cd7f6] transition-all duration-300"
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
                className={`h-16 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${
                  filled
                    ? 'bg-[#4cd7f6]/20 border-[#4cd7f6]/50 text-[#4cd7f6]'
                    : 'bg-[#0a0e17] border-white/10 text-slate-500 hover:border-[#4cd7f6]/40'
                }`}
              >
                <Droplets className={`w-4 h-4 ${filled ? 'fill-[#4cd7f6]/40' : ''}`} />
                <span className="text-[10px] font-mono-num">250ml</span>
              </button>
            );
          })}
        </div>

        {/* Custom ml */}
        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/10">
          <label className="text-xs text-slate-400">Custom amount (ml):</label>
          <input
            type="number"
            min={50}
            max={2000}
            step={50}
            value={customMl}
            onChange={(e) => setCustomMl(Number(e.target.value) || 250)}
            className="w-28 px-3 py-1.5 rounded-xl bg-[#0a0e17] border border-white/10 text-sm font-mono-num text-white"
          />
          <button
            onClick={() => onAddWater(customMl)}
            className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors"
          >
            Log Custom
          </button>
        </div>
      </div>

      {/* Scheduled Hydration Reminders */}
      <div className="glass-card rounded-2xl p-6">
        <h3 className="text-base font-semibold text-white flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-[#4cd7f6]" />
          Hydration Checkpoints
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {reminders.map((r) => (
            <button
              key={r.id}
              onClick={() => onToggleReminder(r.id)}
              className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-colors ${
                r.enabled
                  ? 'bg-[#4cd7f6]/10 border-[#4cd7f6]/30 text-white'
                  : 'bg-[#0a0e17] border-white/10 text-slate-400'
              }`}
            >
              <div>
                <div className="font-mono-num text-sm font-semibold">{r.time}</div>
                <div className="text-xs opacity-80">{r.label}</div>
              </div>
              <CheckCircle2
                className={`w-5 h-5 ${r.enabled ? 'text-[#4cd7f6]' : 'text-slate-600'}`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
