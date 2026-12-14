import { Bot, Camera, Droplets, Flame, Plus, Trash2, Utensils } from 'lucide-react';
import { ActiveTab, FoodLogEntry, UserProfile, WaterLog, WeightLogEntry } from '../types';
import { WeightTracker } from './WeightTracker';
import { BmiTrajectoryChart } from './BmiTrajectoryChart';
import { BmiCaloriePlanner } from './BmiCaloriePlanner';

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
  onSaveProfile: (updated: UserProfile) => void;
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
  onAddWeightLog,
  onSaveProfile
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
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calorie Ring & Macros */}
        <div className="lg:col-span-2 glass-card rounded-[28px] p-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-40 h-40 shrink-0 flex items-center justify-center rounded-full inset-surface p-2">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132">
                <defs>
                  <linearGradient id="calorieRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  stroke="rgba(148,163,184,0.22)"
                  strokeWidth="12"
                  fill="none"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  stroke="url(#calorieRingGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute w-24 h-24 rounded-full glass-card flex flex-col items-center justify-center text-center">
                <span className="text-xl font-bold font-mono-num text-slate-900">{remaining}</span>
                <span className="text-[10px] font-medium text-slate-500">kcal left</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Flame className="w-4 h-4 text-blue-600" />
                    Daily Energy Balance
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Eat <span className="font-mono-num font-semibold text-slate-800">{totalCalories}</span> /{' '}
                    <span className="font-mono-num">{profile.targetCalories}</span> kcal · Burn Goal{' '}
                    <span className="font-mono-num font-semibold text-cyan-600">
                      {profile.dailyBurnTarget ?? Math.max(250, profile.tdee - Math.round(profile.bmr * 1.2))} kcal
                    </span>{' '}
                    · BMI <span className="font-mono-num font-semibold text-blue-600">{profile.bmi}</span> ({profile.bmiCategory})
                  </p>
                </div>
                <span className="text-xs font-mono-num font-bold px-3 py-1 rounded-full neu-btn-primary">
                  {caloriePct}%
                </span>
              </div>

              {/* Macro Bars */}
              <div className="grid sm:grid-cols-2 gap-x-5 gap-y-3.5 pt-1">
                {[
                  { label: 'Protein', current: totalProtein, target: profile.proteinGrams, grad: 'from-blue-600 to-cyan-400' },
                  { label: 'Carbs', current: totalCarbs, target: profile.carbsGrams, grad: 'from-indigo-500 to-blue-400' },
                  { label: 'Fat', current: totalFat, target: profile.fatGrams, grad: 'from-cyan-500 to-teal-400' },
                  { label: 'Fiber', current: totalFiber, target: profile.fiberGrams, grad: 'from-emerald-500 to-teal-400' }
                ].map((m) => {
                  const pct = Math.min(100, Math.round((m.current / Math.max(m.target, 1)) * 100));
                  return (
                    <div key={m.label}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-slate-700 font-semibold">{m.label}</span>
                        <span className="font-mono-num text-slate-700 font-medium">
                          {m.current}g <span className="text-slate-400">/ {m.target}g</span>
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full inset-surface p-0.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${m.grad} transition-all duration-300`}
                          style={{ width: `${pct}%` }}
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
        <div className="space-y-5">
          <div className="glass-card rounded-[28px] p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => onNavigate('scanner')}
                className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl neu-btn-soft text-xs font-semibold text-blue-600 transition-all"
              >
                <div className="w-8 h-8 rounded-xl neu-btn-primary flex items-center justify-center">
                  <Camera className="w-4 h-4 text-white" />
                </div>
                Scan Meal AI
              </button>
              <button
                onClick={() => onNavigate('coach')}
                className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl neu-btn-soft text-xs font-semibold text-cyan-700 transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-sm">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                Ask AI Coach
              </button>
              <button
                onClick={onOpenManualFood}
                className="col-span-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full neu-btn-primary text-xs font-semibold transition-all"
              >
                <Plus className="w-4 h-4" />
                Log Verified Food / Custom Meal
              </button>
            </div>
          </div>

          <div className="glass-card rounded-[28px] p-5">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-cyan-500" />
                Hydration
              </span>
              <span className="text-xs font-mono-num font-semibold text-blue-600">
                {waterLog.consumedMl} / {profile.waterTargetMl} ml
              </span>
            </div>
            <div className="h-3 rounded-full inset-surface p-0.5 overflow-hidden mb-3">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
            <button
              onClick={() => onAddWater(250)}
              className="w-full py-2 rounded-full neu-btn-soft text-xs font-semibold text-blue-600 transition-all"
            >
              + Add 250 ml Glass
            </button>
          </div>
        </div>
      </div>

      {/* Interactive BMI & Calorie Burn / Eat Planner */}
      <BmiCaloriePlanner profile={profile} onSaveProfile={onSaveProfile} />

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <WeightTracker
          weightLogs={weightLogs}
          targetWeightKg={profile.targetWeightKg}
          onAddWeightLog={onAddWeightLog}
        />
        <BmiTrajectoryChart weightLogs={weightLogs} profile={profile} />
      </div>

      {/* Today's Food Journal */}
      <div className="glass-card rounded-[28px] p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Utensils className="w-4 h-4 text-blue-600" />
            Today’s Food Journal
          </h3>
          <button
            onClick={onOpenManualFood}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            + Add Entry
          </button>
        </div>

        {foodLogs.length === 0 ? (
          <div className="inset-surface rounded-2xl p-6 text-center text-sm text-slate-500">
            No meals logged yet today. Scan a meal photo or search the verified food database!
          </div>
        ) : (
          <div className="space-y-3">
            {foodLogs.map((entry) => (
              <div
                key={entry.id}
                className="inset-surface rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full neu-btn-soft text-blue-600">
                      {entry.mealType}
                    </span>
                    <span className="font-semibold text-sm text-slate-800">{entry.name}</span>
                  </div>
                  <div className="text-xs font-mono-num text-slate-500">
                    <span className="text-blue-600 font-semibold">{entry.calories} kcal</span> · P {entry.protein}g · C {entry.carbs}g · F {entry.fat}g · Fiber {entry.fiber}g
                  </div>
                </div>
                <button
                  onClick={() => onDeleteFoodLog(entry.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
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
