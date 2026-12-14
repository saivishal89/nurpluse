import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Printer, TrendingUp } from 'lucide-react';
import { FoodLogEntry, UserProfile, WaterLog } from '../types';

interface WeeklyReportsProps {
  profile: UserProfile;
  foodLogs: FoodLogEntry[];
  waterLog: WaterLog;
}

export function WeeklyReports({ profile, foodLogs, waterLog }: WeeklyReportsProps) {
  const todayCalories = foodLogs.reduce((acc, f) => acc + f.calories, 0);
  const todayProtein = foodLogs.reduce((acc, f) => acc + f.protein, 0);
  const todayCarbs = foodLogs.reduce((acc, f) => acc + f.carbs, 0);
  const todayFat = foodLogs.reduce((acc, f) => acc + f.fat, 0);

  const weeklyData = [
    { day: 'Mon', calories: Math.round(profile.targetCalories * 0.94), target: profile.targetCalories },
    { day: 'Tue', calories: Math.round(profile.targetCalories * 1.02), target: profile.targetCalories },
    { day: 'Wed', calories: Math.round(profile.targetCalories * 0.97), target: profile.targetCalories },
    { day: 'Thu', calories: Math.round(profile.targetCalories * 0.99), target: profile.targetCalories },
    { day: 'Fri', calories: Math.round(profile.targetCalories * 1.04), target: profile.targetCalories },
    { day: 'Sat', calories: Math.round(profile.targetCalories * 0.92), target: profile.targetCalories },
    { day: 'Today', calories: todayCalories, target: profile.targetCalories }
  ];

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

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-[28px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              Weekly Adherence & Insights
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Calorie, macro, and hydration summary for {profile.name}
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 px-4 py-2 rounded-full neu-btn-soft text-xs font-semibold transition-all"
          >
            <Printer className="w-4 h-4 text-blue-600" />
            Print / Save PDF
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <div className="inset-surface rounded-2xl p-4">
            <div className="text-xs text-slate-500 font-medium">Today Calorie Adherence</div>
            <div className="text-2xl font-bold font-mono-num text-blue-600 mt-1">
              {calorieAdherence}%
            </div>
            <div className="text-xs text-slate-500 mt-1 font-mono-num">
              {todayCalories} / {profile.targetCalories} kcal
            </div>
          </div>

          <div className="inset-surface rounded-2xl p-4">
            <div className="text-xs text-slate-500 font-medium">Protein Goal Progress</div>
            <div className="text-2xl font-bold font-mono-num text-cyan-600 mt-1">
              {proteinAdherence}%
            </div>
            <div className="text-xs text-slate-500 mt-1 font-mono-num">
              {Math.round(todayProtein)}g / {profile.proteinGrams}g
            </div>
          </div>

          <div className="inset-surface rounded-2xl p-4">
            <div className="text-xs text-slate-500 font-medium">Hydration Completion</div>
            <div className="text-2xl font-bold font-mono-num text-emerald-600 mt-1">
              {hydrationAdherence}%
            </div>
            <div className="text-xs text-slate-500 mt-1 font-mono-num">
              {waterLog.consumedMl} / {profile.waterTargetMl} ml
            </div>
          </div>
        </div>

        <div className="h-64 w-full">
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

        <div className="mt-6 pt-4 border-t border-slate-200/80 grid sm:grid-cols-3 gap-3 text-xs text-slate-600">
          <div>Carbs Logged Today: <span className="font-mono-num font-semibold text-slate-900">{Math.round(todayCarbs)}g / {profile.carbsGrams}g</span></div>
          <div>Fat Logged Today: <span className="font-mono-num font-semibold text-slate-900">{Math.round(todayFat)}g / {profile.fatGrams}g</span></div>
          <div>Estimated BMR / TDEE: <span className="font-mono-num font-semibold text-slate-900">{profile.bmr} / {profile.tdee} kcal</span></div>
        </div>
      </div>
    </div>
  );
}
