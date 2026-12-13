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
  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#4cd7f6]" />
            WHO BMI Trajectory
          </h3>
          <p className="text-xs text-slate-400">
            Current BMI: <span className="font-mono-num text-white">{bmi}</span> ({category}) · Healthy:{' '}
            <span className="font-mono-num text-[#4edea3]">{healthyRangeKg[0]}–{healthyRangeKg[1]} kg</span>
          </p>
        </div>
      </div>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={weightLogs} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
            <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickFormatter={(v) => String(v).slice(5)} />
            <YAxis stroke="#64748b" fontSize={11} domain={[16, 34]} />
            <Tooltip contentStyle={{ backgroundColor: '#121620', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '12px' }} />
            <ReferenceLine y={18.5} stroke="#4cd7f6" strokeDasharray="3 3" />
            <ReferenceLine y={25} stroke="#4edea3" strokeDasharray="3 3" />
            <ReferenceLine y={30} stroke="#f43f5e" strokeDasharray="3 3" />
            <Line type="monotone" dataKey="bmi" name="BMI" stroke="#4cd7f6" strokeWidth={2.5} dot={{ r: 3.5, fill: '#4cd7f6' }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
