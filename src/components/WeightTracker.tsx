import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Scale, Plus } from 'lucide-react';
import { WeightLogEntry } from '../types';
import { NumericInput } from './NumericInput';

interface WeightTrackerProps {
  weightLogs: WeightLogEntry[];
  currentWeightKg: number;
  targetWeightKg: number;
  onAddWeightLog: (weightKg: number, note?: string) => void;
}

export function WeightTracker({
  weightLogs,
  currentWeightKg,
  targetWeightKg,
  onAddWeightLog
}: WeightTrackerProps) {
  const latest = weightLogs[weightLogs.length - 1]?.weightKg ?? currentWeightKg;
  const [weightInput, setWeightInput] = useState(latest);
  const [noteInput, setNoteInput] = useState('');

  useEffect(() => {
    setWeightInput(latest);
  }, [latest]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(weightInput) || weightInput < 30 || weightInput > 300) return;
    onAddWeightLog(Number(weightInput.toFixed(1)), noteInput.trim() || undefined);
    setNoteInput('');
  };

  return (
    <div className="glass-card rounded-[28px] p-6 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Scale className="w-4 h-4 text-blue-600" />
            Weight Progression
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Current: <span className="font-mono-num font-semibold text-slate-800">{latest} kg</span> · Goal:{' '}
            <span className="font-mono-num font-semibold text-blue-600">{targetWeightKg} kg</span>
          </p>
        </div>
      </div>

      <div className="h-52 w-full">
        {weightLogs.length === 0 ? (
          <div className="inset-surface h-full rounded-2xl flex items-center justify-center text-center px-6 text-xs text-slate-500">
            No weigh-ins logged yet. Log your current weight below to start tracking your progression.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weightLogs} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickFormatter={(v) => String(v).slice(5)} />
              <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#f8fbff',
                  border: '1px solid rgba(255,255,255,0.9)',
                  borderRadius: '14px',
                  boxShadow: '0 8px 20px rgba(148,163,184,0.3)',
                  color: '#0f172a',
                  fontSize: '12px'
                }}
              />
              <ReferenceLine y={targetWeightKg} stroke="#06b6d4" strokeDasharray="4 4" />
              <Area
                type="monotone"
                dataKey="weightKg"
                name="Weight (kg)"
                stroke="#2563eb"
                strokeWidth={2.5}
                fill="url(#weightGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 pt-4 border-t border-slate-200/80 flex flex-wrap gap-2">
        <NumericInput
          allowDecimal
          min={30}
          max={300}
          value={weightInput}
          fallback={latest}
          onValueChange={setWeightInput}
          className="w-24 px-3 py-1.5 rounded-full neu-input text-sm font-mono-num"
          placeholder="kg"
        />
        <input
          type="text"
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          className="flex-1 min-w-[120px] px-3.5 py-1.5 rounded-full neu-input text-xs placeholder:text-slate-400"
          placeholder="Optional note (e.g. Morning fasted)"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full neu-btn-primary text-xs font-semibold transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          Log
        </button>
      </form>
    </div>
  );
}
