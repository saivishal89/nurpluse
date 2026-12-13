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
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#4edea3]" />
              Weekly Adherence & Insights
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Calorie, macro, and hydration summary for {profile.name}
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <div className="inset-surface rounded-xl p-4">
            <div className="text-xs text-slate-400">Today Calorie Adherence</div>
            <div className="text-2xl font-bold font-mono-num text-[#ff5708] mt-1">
              {calorieAdherence}%
            </div>
            <div className="text-xs text-slate-400 mt-1 font-mono-num">
              {todayCalories} / {profile.targetCalories} kcal
            </div>
          </div>

          <div className="inset-surface rounded-xl p-4">
            <div className="text-xs text-slate-400">Protein Goal Progress</div>
            <div className="text-2xl font-bold font-mono-num text-[#4edea3] mt-1">
              {proteinAdherence}%
            </div>
            <div className="text-xs text-slate-400 mt-1 font-mono-num">
              {Math.round(todayProtein)}g / {profile.proteinGrams}g
            </div>
          </div>

          <div className="inset-surface rounded-xl p-4">
            <div className="text-xs text-slate-400">Hydration Completion</div>
            <div className="text-2xl font-bold font-mono-num text-[#4cd7f6] mt-1">
              {hydrationAdherence}%
            </div>
            <div className="text-xs text-slate-400 mt-1 font-mono-num">
              {waterLog.consumedMl} / {profile.waterTargetMl} ml
            </div>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#121620',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  fontSize: '12px'
                }}
              />
              <Bar dataKey="calories" name="Calories (kcal)" fill="#ff5708" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 grid sm:grid-cols-3 gap-3 text-xs text-slate-300">
          <div>Carbs Logged Today: <span className="font-mono-num text-white">{Math.round(todayCarbs)}g / {profile.carbsGrams}g</span></div>
          <div>Fat Logged Today: <span className="font-mono-num text-white">{Math.round(todayFat)}g / {profile.fatGrams}g</span></div>
          <div>Estimated BMR / TDEE: <span className="font-mono-num text-white">{profile.bmr} / {profile.tdee} kcal</span></div>
        </div>
      </div>
    </div>
  );
}
