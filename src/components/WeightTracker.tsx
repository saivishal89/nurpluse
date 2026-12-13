import { useState } from 'react';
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

interface WeightTrackerProps {
  weightLogs: WeightLogEntry[];
  targetWeightKg: number;
  onAddWeightLog: (weightKg: number, note?: string) => void;
}

export function WeightTracker({
  weightLogs,
  targetWeightKg,
  onAddWeightLog
}: WeightTrackerProps) {
  const latest = weightLogs[weightLogs.length - 1]?.weightKg ?? targetWeightKg;
  const [weightInput, setWeightInput] = useState(String(latest));
  const [noteInput, setNoteInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(weightInput);
    if (Number.isNaN(val) || val < 30 || val > 300) return;
    onAddWeightLog(Number(val.toFixed(1)), noteInput.trim() || undefined);
    setNoteInput('');
  };

  return (
    <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#4edea3]" />
            Weight Progression
          </h3>
          <p className="text-xs text-slate-400">
            Current: <span className="font-mono-num text-white">{latest} kg</span> · Goal:{' '}
            <span className="font-mono-num text-[#4edea3]">{targetWeightKg} kg</span>
          </p>
        </div>
      </div>

      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={weightLogs} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4edea3" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#4edea3" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
            <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickFormatter={(v) => String(v).slice(5)} />
            <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#121620',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px',
                fontSize: '12px'
              }}
            />
            <ReferenceLine y={targetWeightKg} stroke="#ff5708" strokeDasharray="4 4" />
            <Area
              type="monotone"
              dataKey="weightKg"
              name="Weight (kg)"
              stroke="#4edea3"
              strokeWidth={2.5}
              fill="url(#weightGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 pt-4 border-t border-white/10 flex flex-wrap gap-2">
        <input
          type="number"
          step="0.1"
          min="30"
          max="300"
          value={weightInput}
          onChange={(e) => setWeightInput(e.target.value)}
          className="w-24 px-3 py-1.5 rounded-xl bg-[#0a0e17] border border-white/10 text-sm font-mono-num text-white"
          placeholder="kg"
        />
        <input
          type="text"
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          className="flex-1 min-w-[120px] px-3 py-1.5 rounded-xl bg-[#0a0e17] border border-white/10 text-xs text-white placeholder:text-slate-500"
          placeholder="Optional note (e.g. Morning fasted)"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#4edea3] text-[#090d16] text-xs font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-3.5 h-3.5" />
          Log
        </button>
      </form>
    </div>
  );
}
