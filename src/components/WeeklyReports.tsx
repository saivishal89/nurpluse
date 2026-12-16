import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Printer, TrendingUp } from 'lucide-react';
import { FoodLogEntry, UserProfile, WaterLog } from '../types';
import { getLastNDaysKeys, getLocalDateKey } from '../utils/date';

interface WeeklyReportsProps {
  profile: UserProfile;
  foodLogs: FoodLogEntry[];
  waterLog: WaterLog;
}

export function WeeklyReports({ profile, foodLogs, waterLog }: WeeklyReportsProps) {
  const todayKey = getLocalDateKey();
  const dailyTotals = new Map<
    string,
    { calories: number; protein: number; carbs: number; fat: number }
  >();

  for (const entry of foodLogs) {
    const key = getLocalDateKey(entry.timestamp);
    const prev = dailyTotals.get(key) || { calories: 0, protein: 0, carbs: 0, fat: 0 };
    dailyTotals.set(key, {
      calories: prev.calories + (Number(entry.calories) || 0),
      protein: prev.protein + (Number(entry.protein) || 0),
      carbs: prev.carbs + (Number(entry.carbs) || 0),
      fat: prev.fat + (Number(entry.fat) || 0)
    });
  }

  const todayStats = dailyTotals.get(todayKey) || { calories: 0, protein: 0, carbs: 0, fat: 0 };
  const todayCalories = Math.round(todayStats.calories);
  const todayProtein = todayStats.protein;
  const todayCarbs = todayStats.carbs;
  const todayFat = todayStats.fat;

  const weeklyData = getLastNDaysKeys(7).map(({ key, label }) => ({
    day: label,
    calories: Math.round(dailyTotals.get(key)?.calories || 0),
    target: profile.targetCalories
  }));

  const calorieAdherence = Math.min(
    100,
    Math.round((todayCalories / Math.max(profile.targetCalories, 1)) * 100)
  );
  const proteinAdherence = Math.min(
    100,
    Math.round((todayProtein / Math.max(profile.proteinGrams, 1)) * 100)
  );
  const hydrationAdherence = Math.min(
    100,
    Math.round((waterLog.consumedMl / Math.max(profile.waterTargetMl, 1)) * 100)
  );

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const adherenceRings = [
    { label: 'Calories', pct: calorieAdherence, stroke: '#2563eb', sub: `${todayCalories}/${profile.targetCalories}` },
    { label: 'Protein', pct: proteinAdherence, stroke: '#06b6d4', sub: `${Math.round(todayProtein)}/${profile.proteinGrams}g` },
    { label: 'Hydration', pct: hydrationAdherence, stroke: '#10b981', sub: `${waterLog.consumedMl}/${profile.waterTargetMl}ml` }
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 3 Circular Adherence Mini-Rings */}
      <div className="glass-card rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              7-Day Adherence
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Summary for {profile.name}
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full neu-btn-soft text-xs font-semibold transition-all shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            <span>Export</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {adherenceRings.map((ring) => {
            const offset = ringCircumference - (ring.pct / 100) * ringCircumference;
            return (
              <div
                key={ring.label}
                className="inset-surface rounded-2xl p-3 sm:p-4 flex flex-col items-center gap-1.5 text-center"
              >
                <div className="relative w-16 h-16 flex items-center justify-center">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                    <circle cx="32" cy="32" r={ringRadius} fill="none" stroke="#dce4f0" strokeWidth="6" />
                    <circle
                      cx="32"
                      cy="32"
                      r={ringRadius}
                      fill="none"
                      stroke={ring.stroke}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={offset}
                    />
                  </svg>
                  <div className="absolute w-10 h-10 rounded-full glass-card flex items-center justify-center">
                    <span className="font-mono-num text-[11px] font-bold text-slate-900">
                      {ring.pct}%
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-800">{ring.label}</span>
                <span className="text-[10px] font-mono-num text-slate-500 truncate max-w-full">
                  {ring.sub}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 7-Day Calorie Intake Bar Chart */}
      <div className="glass-card rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] sm:text-base font-semibold text-slate-900">7-Day Calorie Intake</h2>
            <p className="text-xs text-slate-500">Target: {profile.targetCalories} kcal / day</p>
          </div>
          <span className="text-xs font-mono-num font-semibold text-blue-600">
            Today {todayCalories} kcal
          </span>
        </div>

        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="weeklyBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
              <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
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
              <Bar dataKey="calories" name="Calories (kcal)" fill="url(#weeklyBarGrad)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="pt-3 border-t border-slate-200/80 grid sm:grid-cols-3 gap-2.5 text-xs text-slate-600">
          <div>Carbs Logged Today: <span className="font-mono-num font-semibold text-slate-900">{Math.round(todayCarbs)}g / {profile.carbsGrams}g</span></div>
          <div>Fat Logged Today: <span className="font-mono-num font-semibold text-slate-900">{Math.round(todayFat)}g / {profile.fatGrams}g</span></div>
          <div>BMR / TDEE: <span className="font-mono-num font-semibold text-slate-900">{profile.bmr} / {profile.tdee} kcal</span></div>
        </div>
      </div>
    </div>
  );
}
