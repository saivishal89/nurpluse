import { Bot, Camera, Droplets, Flame, Plus, Trash2, Utensils } from 'lucide-react';
import { ActiveTab, FoodLogEntry, UserProfile, WaterLog, WeightLogEntry } from '../types';
import { WeightTracker } from './WeightTracker';
import { BmiTrajectoryChart } from './BmiTrajectoryChart';

interface DashboardProps {
  profile: UserProfile;
  foodLogs: FoodLogEntry[];
  waterLog: WaterLog;
  weightLogs: WeightLogEntry[];
  onNavigate: (tab: ActiveTab) => void;
  onOpenManualFood: () => void;
  onDeleteFoodLog: (id: string) => void;
  onAddWater: (amountMl: number) => void;
  onAddWeightLog: (weightKg: number, note?: string) => void;
}

export function Dashboard({
  profile,
  foodLogs,
  waterLog,
  weightLogs,
  onNavigate,
  onOpenManualFood,
  onDeleteFoodLog,
  onAddWater,
  onAddWeightLog
}: DashboardProps) {
  const totalCalories = foodLogs.reduce((sum, item) => sum + item.calories, 0);
  const totalProtein = Math.round(foodLogs.reduce((sum, item) => sum + item.protein, 0));
  const totalCarbs = Math.round(foodLogs.reduce((sum, item) => sum + item.carbs, 0));
  const totalFat = Math.round(foodLogs.reduce((sum, item) => sum + item.fat, 0));
  const totalFiber = Math.round(foodLogs.reduce((sum, item) => sum + item.fiber, 0));

  const remaining = Math.max(0, profile.targetCalories - totalCalories);
  const caloriePct = Math.min(100, Math.round((totalCalories / Math.max(profile.targetCalories, 1)) * 100));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (caloriePct / 100) * circumference;

  const waterPct = Math.min(100, Math.round((waterLog.consumedMl / Math.max(profile.waterTargetMl, 1)) * 100));

  return (
    <div className="space-y-6">
      {/* Top Hero Grid */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Calorie Ring & Macros */}
        <div className="lg:col-span-2 glass-card rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132">
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="12"
                  fill="none"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  stroke="#ff5708"
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold font-mono-num text-white">{remaining}</span>
                <span className="text-[11px] text-slate-400">kcal left</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#ff5708]" />
                    Daily Energy Balance
                  </h2>
                  <p className="text-xs text-slate-400">
                    <span className="font-mono-num text-white">{totalCalories}</span> /{' '}
                    <span className="font-mono-num">{profile.targetCalories}</span> kcal consumed
                  </p>
                </div>
                <span className="text-xs font-mono-num px-2.5 py-1 rounded-full bg-[#ff5708]/15 text-[#ff884d]">
                  {caloriePct}%
                </span>
              </div>

              {/* Macro Bars */}
              <div className="grid sm:grid-cols-2 gap-x-5 gap-y-3 pt-1">
                {[
                  { label: 'Protein', current: totalProtein, target: profile.proteinGrams, color: '#4edea3' },
                  { label: 'Carbs', current: totalCarbs, target: profile.carbsGrams, color: '#ff5708' },
                  { label: 'Fat', current: totalFat, target: profile.fatGrams, color: '#4cd7f6' },
                  { label: 'Fiber', current: totalFiber, target: profile.fiberGrams, color: '#a78bfa' }
                ].map((m) => {
                  const pct = Math.min(100, Math.round((m.current / Math.max(m.target, 1)) * 100));
                  return (
                    <div key={m.label}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-slate-300 font-medium">{m.label}</span>
                        <span className="font-mono-num text-slate-300">
                          {m.current}g <span className="text-slate-500">/ {m.target}g</span>
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#0a0e17] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: m.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* AI Launcher & Quick Hydration */}
        <div className="space-y-4">
          <div className="glass-card rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onNavigate('scanner')}
                className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-[#ff5708]/15 hover:bg-[#ff5708]/25 border border-[#ff5708]/35 text-xs font-medium text-[#ff884d] transition-colors"
              >
                <Camera className="w-5 h-5" />
                Scan Meal AI
              </button>
              <button
                onClick={() => onNavigate('coach')}
                className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-[#4edea3]/15 hover:bg-[#4edea3]/25 border border-[#4edea3]/35 text-xs font-medium text-[#4edea3] transition-colors"
              >
                <Bot className="w-5 h-5" />
                Ask AI Coach
              </button>
              <button
                onClick={onOpenManualFood}
                className="col-span-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
                Log Verified Food / Custom Meal
              </button>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-[#4cd7f6]" />
                Hydration
              </span>
              <span className="text-xs font-mono-num text-[#4cd7f6]">
                {waterLog.consumedMl} / {profile.waterTargetMl} ml
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#0a0e17] overflow-hidden mb-3">
              <div
                className="h-full bg-[#4cd7f6] transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
            <button
              onClick={() => onAddWater(250)}
              className="w-full py-2 rounded-xl bg-[#4cd7f6]/15 hover:bg-[#4cd7f6]/25 border border-[#4cd7f6]/30 text-xs font-semibold text-[#4cd7f6] transition-colors"
            >
              + Add 250 ml Glass
            </button>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-5">
        <WeightTracker
          weightLogs={weightLogs}
          targetWeightKg={profile.targetWeightKg}
          onAddWeightLog={onAddWeightLog}
        />
        <BmiTrajectoryChart weightLogs={weightLogs} profile={profile} />
      </div>

      {/* Today's Food Journal */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Utensils className="w-4 h-4 text-[#ff5708]" />
            Today’s Food Journal
          </h3>
          <button
            onClick={onOpenManualFood}
            className="text-xs font-semibold text-[#4edea3] hover:underline"
          >
            + Add Entry
          </button>
        </div>

        {foodLogs.length === 0 ? (
          <div className="inset-surface rounded-xl p-6 text-center text-sm text-slate-400">
            No meals logged yet today. Scan a meal photo or search the verified food database!
          </div>
        ) : (
          <div className="space-y-2.5">
            {foodLogs.map((entry) => (
              <div
                key={entry.id}
                className="inset-surface rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:border-white/15 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/[0.06] text-slate-300">
                      {entry.mealType}
                    </span>
                    <span className="font-medium text-sm text-white">{entry.name}</span>
                  </div>
                  <div className="text-xs font-mono-num text-slate-400">
                    <span className="text-[#ff884d]">{entry.calories} kcal</span> · P {entry.protein}g · C {entry.carbs}g · F {entry.fat}g · Fiber {entry.fiber}g
                  </div>
                </div>
                <button
                  onClick={() => onDeleteFoodLog(entry.id)}
                  className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  title="Remove meal"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
