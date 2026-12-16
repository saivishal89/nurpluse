import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity } from 'lucide-react';
import { UserProfile, WeightLogEntry } from '../types';
import { calculateBMI } from '../utils/calculator';

interface BmiTrajectoryChartProps {
  weightLogs: WeightLogEntry[];
  profile: UserProfile;
}

export function BmiTrajectoryChart({ weightLogs, profile }: BmiTrajectoryChartProps) {
  const { bmi, category, healthyRangeKg } = calculateBMI(profile.weightKg, profile.heightCm);
  const chartData = weightLogs.map((entry) => ({
    ...entry,
    bmi: calculateBMI(entry.weightKg, profile.heightCm).bmi
  }));
  const allBmis = chartData.map((d) => d.bmi);
  const yMin = allBmis.length ? Math.floor(Math.min(16, ...allBmis) - 1) : 16;
  const yMax = allBmis.length ? Math.ceil(Math.max(32, ...allBmis) + 1) : 34;

  return (
    <div className="glass-card rounded-[28px] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-600" />
            WHO BMI Trajectory
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Current BMI: <span className="font-mono-num font-semibold text-slate-800">{bmi}</span> ({category}) · Healthy:{' '}
            <span className="font-mono-num font-semibold text-emerald-600">{healthyRangeKg[0]}–{healthyRangeKg[1]} kg</span>
          </p>
        </div>
      </div>
      <div className="h-52 w-full">
        {chartData.length === 0 ? (
          <div className="inset-surface h-full rounded-2xl flex items-center justify-center text-center px-6 text-xs text-slate-500">
            Log a weigh-in to plot your WHO BMI trajectory over time.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickFormatter={(v) => String(v).slice(5)} />
              <YAxis stroke="#64748b" fontSize={11} domain={[yMin, yMax]} />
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
              <ReferenceLine y={18.5} stroke="#06b6d4" strokeDasharray="3 3" />
              <ReferenceLine y={25} stroke="#10b981" strokeDasharray="3 3" />
              <ReferenceLine y={30} stroke="#f43f5e" strokeDasharray="3 3" />
              <Line
                type="monotone"
                dataKey="bmi"
                name="BMI"
                stroke="#2563eb"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
