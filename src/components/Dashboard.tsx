import { Bell, Bot, Camera, Droplets, Flame, PieChart, Plus, Trash2, Utensils } from 'lucide-react';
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
  onOpenProfile?: () => void;
  onOpenNotifications?: () => void;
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
  onOpenProfile,
  onOpenNotifications,
  onDeleteFoodLog,
  onAddWater,
  onAddWeightLog,
  onSaveProfile
}: DashboardProps) {
  const totalCalories = Math.round(foodLogs.reduce((sum, item) => sum + (Number(item.calories) || 0), 0));
  const totalProtein = Math.round(foodLogs.reduce((sum, item) => sum + (Number(item.protein) || 0), 0));
  const totalCarbs = Math.round(foodLogs.reduce((sum, item) => sum + (Number(item.carbs) || 0), 0));
  const totalFat = Math.round(foodLogs.reduce((sum, item) => sum + (Number(item.fat) || 0), 0));
  const totalFiber = Math.round(foodLogs.reduce((sum, item) => sum + (Number(item.fiber) || 0), 0));

  const remaining = Math.max(0, profile.targetCalories - totalCalories);
  const overCalories = Math.max(0, totalCalories - profile.targetCalories);
  const caloriePct = Math.min(100, Math.round((totalCalories / Math.max(profile.targetCalories, 1)) * 100));
  const burnGoal = profile.dailyBurnTarget ?? Math.max(250, profile.tdee - Math.round(profile.bmr * 1.2));
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (caloriePct / 100) * circumference;

  const waterPct = Math.min(100, Math.round((waterLog.consumedMl / Math.max(profile.waterTargetMl, 1)) * 100));
  const totalGlasses = Math.max(8, Math.ceil(profile.waterTargetMl / 250));
  const filledGlasses = Math.floor(waterLog.consumedMl / 250);
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="space-y-3.5 sm:space-y-6">
      {!profile.profileConfigured && onOpenProfile && (
        <div className="glass-card rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 border border-blue-200/80">
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-slate-900">
              Complete your biometrics for personalized targets
            </div>
            <div className="text-[11px] text-slate-500">
              Showing starter baseline until you enter your age, height, weight &amp; goal.
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenProfile}
            className="neu-btn-primary rounded-full px-3.5 py-1.5 text-xs font-semibold shrink-0"
          >
            Set Profile
          </button>
        </div>
      )}
      {/* Top Hero Grid */}
      <div className="grid lg:grid-cols-3 gap-3.5 sm:gap-6">
        {/* 1. Hero Daily Energy Balance Card */}
        <div className="lg:col-span-2 glass-card rounded-[24px] sm:rounded-[28px] p-4 sm:p-6 space-y-3.5 sm:space-y-5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Flame className="w-4 h-4 text-blue-600" />
                Daily Energy Balance
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 capitalize">
                {todayLabel} · {profile.goal.replace('_', ' ')}
              </p>
            </div>
            <span className="text-xs font-mono-num font-bold px-3 py-1 rounded-full neu-btn-primary">
              {caloriePct}%
            </span>
          </div>

          {/* Ring + Compact Eat/Burn/BMI Summary */}
          <div className="flex items-center gap-3 sm:gap-6">
            <div className="relative w-24 h-24 sm:w-36 sm:h-36 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 sm:w-36 sm:h-36 -rotate-90" viewBox="0 0 120 120">
                <defs>
                  <linearGradient id="calorieRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2563eb" />
                    <stop offset="55%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
                <circle cx="60" cy="60" r={radius} stroke="#e6ecf4" strokeWidth="11" fill="none" />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  stroke="url(#calorieRingGrad)"
                  strokeWidth="11"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute w-[62px] h-[62px] sm:w-24 sm:h-24 rounded-full glass-card flex flex-col items-center justify-center text-center">
                <span className="text-base sm:text-2xl font-bold font-mono-num text-slate-900 leading-none">
                  {overCalories > 0 ? overCalories : remaining}
                </span>
                <span className="text-[9px] sm:text-[10px] font-semibold text-slate-500 mt-0.5 sm:mt-1">
                  {overCalories > 0 ? 'kcal over' : 'kcal left'}
                </span>
              </div>
            </div>

            <div className="flex-1 min-w-0 grid grid-cols-1 gap-2">
              <div className="inset-surface rounded-2xl px-3 sm:px-3.5 py-1.5 sm:py-2 flex items-center justify-between gap-2 min-w-0">
                <span className="text-[11px] sm:text-xs text-slate-500 font-medium shrink-0">Eat</span>
                <span className="text-[11px] sm:text-xs font-mono-num font-bold text-slate-900 whitespace-nowrap truncate">
                  {totalCalories.toLocaleString()} / {profile.targetCalories.toLocaleString()} kcal
                </span>
              </div>
              <div className="inset-surface rounded-2xl px-3 sm:px-3.5 py-1.5 sm:py-2 flex items-center justify-between gap-2 min-w-0">
                <span className="text-[11px] sm:text-xs text-slate-500 font-medium shrink-0">Burn</span>
                <span className="text-[11px] sm:text-xs font-mono-num font-bold text-slate-900 whitespace-nowrap">{burnGoal} kcal</span>
              </div>
              <div className="inset-surface rounded-2xl px-3 sm:px-3.5 py-1.5 sm:py-2 flex items-center justify-between gap-2 min-w-0">
                <span className="text-[11px] sm:text-xs text-slate-500 font-medium shrink-0">BMI</span>
                <span className="text-[11px] sm:text-xs font-mono-num font-bold text-blue-600 whitespace-nowrap">
                  {profile.bmi} ({profile.bmiCategory})
                </span>
              </div>
            </div>
          </div>

          {/* 2x2 Macro Bars */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {[
              { label: 'Protein', current: totalProtein, target: profile.proteinGrams, barClass: 'bar-protein' },
              { label: 'Carbs', current: totalCarbs, target: profile.carbsGrams, barClass: 'bar-carbs' },
              { label: 'Fat', current: totalFat, target: profile.fatGrams, barClass: 'bar-fat' },
              { label: 'Fiber', current: totalFiber, target: profile.fiberGrams, barClass: 'bar-fiber' }
            ].map((m) => {
              const pct = Math.min(100, Math.round((m.current / Math.max(m.target, 1)) * 100));
              return (
                <div key={m.label} className="inset-surface rounded-2xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-1">
                    <span className="text-slate-700 font-semibold">{m.label}</span>
                    <span className="font-mono-num text-[11px] text-slate-500 font-medium">
                      {m.current}/{m.target}g
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#edf2f8] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.barClass} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Quick Actions & 3. Quick Hydration */}
        <div className="space-y-3.5 sm:space-y-5 min-w-0">
          <div className="glass-card rounded-[24px] sm:rounded-[28px] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>
              <div className="flex items-center gap-1.5">
                {onOpenNotifications && (
                  <button
                    type="button"
                    onClick={onOpenNotifications}
                    className="h-7 inline-flex items-center justify-center gap-1 px-2.5 rounded-full neu-btn-soft text-[11px] font-semibold text-slate-700 hover:text-blue-600"
                  >
                    <Bell className="w-3 h-3 text-blue-600" />
                    Reminders
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('reports')}
                  className="h-7 inline-flex items-center justify-center gap-1 px-2.5 rounded-full neu-btn-soft text-[11px] font-semibold text-blue-600"
                >
                  <PieChart className="w-3 h-3" />
                  Insights
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="h-full flex flex-col items-start justify-center gap-1 p-3.5 rounded-2xl neu-btn-soft text-left transition-transform duration-150 active:scale-[0.98]"
              >
                <Camera className="w-5 h-5 text-blue-600 mb-0.5" />
                <span className="text-xs font-semibold text-slate-900">Scan Meal AI</span>
                <span className="text-[11px] text-slate-500">Photo macro scan</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('coach')}
                className="h-full flex flex-col items-start justify-center gap-1 p-3.5 rounded-2xl neu-btn-soft text-left transition-transform duration-150 active:scale-[0.98]"
              >
                <Bot className="w-5 h-5 text-blue-600 mb-0.5" />
                <span className="text-xs font-semibold text-slate-900">Ask AI Coach</span>
                <span className="text-[11px] text-slate-500">Meal &amp; swap advice</span>
              </button>
            </div>
            <button
              onClick={onOpenManualFood}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full neu-btn-primary text-xs font-semibold transition-transform duration-150 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              Log Verified Food / Custom Meal
            </button>
          </div>

          <div className="glass-card rounded-[24px] sm:rounded-[28px] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onNavigate('water')}
                className="flex items-center gap-2 text-left"
              >
                <Droplets className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Quick Hydration</h2>
                  <p className="text-[11px] text-slate-500">
                    {filledGlasses} of {totalGlasses} glasses logged
                  </p>
                </div>
              </button>
              <span className="text-xs font-mono-num font-bold text-slate-900">
                {waterLog.consumedMl.toLocaleString()} / {profile.waterTargetMl.toLocaleString()} ml
              </span>
            </div>
            <div className="h-3 rounded-full inset-surface p-0.5 overflow-hidden">
              <div
                className="h-full rounded-full bar-protein transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
            <button
              onClick={() => onAddWater(250)}
              className="w-full py-2.5 rounded-full neu-btn-soft text-xs font-semibold text-slate-700 hover:text-blue-600 transition-transform duration-150 active:scale-[0.98]"
            >
              + Add 250 ml Glass
            </button>
          </div>
        </div>
      </div>

      {/* Interactive BMI & Calorie Burn / Eat Planner */}
      <BmiCaloriePlanner profile={profile} onSaveProfile={onSaveProfile} />

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
        <WeightTracker
          weightLogs={weightLogs}
          currentWeightKg={profile.weightKg}
          targetWeightKg={profile.targetWeightKg}
          onAddWeightLog={onAddWeightLog}
        />
        <BmiTrajectoryChart weightLogs={weightLogs} profile={profile} />
      </div>

      {/* Today's Food Journal */}
      <div className="glass-card rounded-[28px] p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[15px] font-semibold text-slate-900 flex items-center gap-2">
            <Utensils className="w-4 h-4 text-blue-600" />
            Today’s Food Journal
          </h3>
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono-num text-slate-500">
              {foodLogs.length} {foodLogs.length === 1 ? 'entry' : 'entries'}
            </span>
            <button
              onClick={onOpenManualFood}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              + Add
            </button>
          </div>
        </div>

        {foodLogs.length === 0 ? (
          <div className="inset-surface rounded-2xl p-6 text-center text-sm text-slate-500">
            No meals logged yet today. Scan a meal photo or search the verified food database!
          </div>
        ) : (
          <div className="space-y-2.5">
            {foodLogs.map((entry) => (
              <div
                key={entry.id}
                className="inset-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold capitalize px-2.5 py-0.5 rounded-full neu-btn-soft text-blue-600">
                      {entry.mealType}
                    </span>
                    <span className="font-semibold text-sm text-slate-900 truncate">{entry.name}</span>
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-500">
                    <span className="text-blue-600 font-semibold">{entry.calories} kcal</span> · P {entry.protein}g · C {entry.carbs}g · F {entry.fat}g · Fib {entry.fiber}g
                  </div>
                </div>
                <button
                  onClick={() => onDeleteFoodLog(entry.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0"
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
