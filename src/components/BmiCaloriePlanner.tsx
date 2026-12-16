import { useEffect, useState } from 'react';
import { Activity, Check, Flame, RotateCcw, Target, Utensils } from 'lucide-react';
import { DietaryPreference, FitnessGoal, UserProfile } from '../types';
import { NumericInput } from './NumericInput';
import {
  calculateBMI,
  calculateBMR,
  calculateMacros,
  calculateTargetCalories,
  calculateTDEE,
  cmToFeetInches,
  feetInchesToCm,
  recomputeProfileTargets
} from '../utils/calculator';

interface BmiCaloriePlannerProps {
  profile: UserProfile;
  onSaveProfile: (updated: UserProfile) => void;
}

export function BmiCaloriePlanner({ profile, onSaveProfile }: BmiCaloriePlannerProps) {
  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [weightKg, setWeightKg] = useState(profile.weightKg);
  const { feet, inches } = cmToFeetInches(heightCm);
  const [targetWeightKg, setTargetWeightKg] = useState(profile.targetWeightKg);
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [diet, setDiet] = useState<DietaryPreference>(profile.dietaryPreference);
  const [eatCalories, setEatCalories] = useState(profile.targetCalories);
  const [burnCalories, setBurnCalories] = useState(
    profile.dailyBurnTarget ?? Math.max(250, profile.tdee - Math.round(profile.bmr * 1.2))
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setHeightCm(profile.heightCm);
    setWeightKg(profile.weightKg);
    setTargetWeightKg(profile.targetWeightKg);
    setGoal(profile.goal);
    setDiet(profile.dietaryPreference);
    setEatCalories(profile.targetCalories);
    setBurnCalories(
      profile.dailyBurnTarget ?? Math.max(250, profile.tdee - Math.round(profile.bmr * 1.2))
    );
  }, [profile]);

  const bmr = calculateBMR(weightKg, heightCm, profile.age, profile.gender);
  const sedentaryBurn = Math.round(bmr * 1.2);
  const totalDailyBurn = sedentaryBurn + Math.max(0, burnCalories);
  const tdeeFromActivity = calculateTDEE(bmr, profile.activityLevel);

  const updateBodyMetric = (nextHeight: number, nextWeight: number) => {
    setHeightCm(nextHeight);
    setWeightKg(nextWeight);
    const nextBmr = calculateBMR(nextWeight, nextHeight, profile.age, profile.gender);
    const nextTdee = calculateTDEE(nextBmr, profile.activityLevel);
    const nextRecommendedEat = calculateTargetCalories(nextTdee, goal, profile.gender);
    const nextBurn = Math.max(0, nextTdee - Math.round(nextBmr * 1.2));
    setBurnCalories(nextBurn);
    setEatCalories(nextRecommendedEat);
  };

  const { bmi, category, healthyRangeKg } = calculateBMI(weightKg, heightCm);
  const { bmi: targetBmi } = calculateBMI(targetWeightKg, heightCm);
  const macros = calculateMacros(eatCalories, diet, goal);

  // Position marker on BMI scale (15 to 35)
  const bmiMarkerPct = Math.min(100, Math.max(0, ((bmi - 15) / 20) * 100));

  const netBalance = eatCalories - totalDailyBurn; // negative = deficit, positive = surplus
  const weeklyChangeKg = Number(((netBalance * 7) / 7700).toFixed(2));
  const weightDelta = Number((targetWeightKg - weightKg).toFixed(1));
  const estimatedWeeks =
    weeklyChangeKg !== 0 && Math.sign(weeklyChangeKg) === Math.sign(weightDelta) && weightDelta !== 0
      ? Math.ceil(Math.abs(weightDelta / weeklyChangeKg))
      : null;

  const applyPreset = (presetGoal: FitnessGoal) => {
    setGoal(presetGoal);
    const recommendedBurn =
      presetGoal === 'shred' ? 400 : presetGoal === 'build_muscle' ? 300 : presetGoal === 'endurance' ? 500 : 300;
    const projectedTdee = sedentaryBurn + recommendedBurn;
    const recommendedEat = calculateTargetCalories(projectedTdee, presetGoal, profile.gender);
    setBurnCalories(recommendedBurn);
    setEatCalories(recommendedEat);
  };

  const isShredSurplusWarning = goal === 'shred' && eatCalories >= totalDailyBurn;

  const handleSave = () => {
    const updated = recomputeProfileTargets({
      ...profile,
      heightCm,
      weightKg,
      targetWeightKg,
      goal,
      dietaryPreference: diet,
      customCalories: eatCalories,
      dailyBurnTarget: burnCalories,
      profileConfigured: true
    });
    onSaveProfile(updated);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleResetAuto = () => {
    const resetProfile = recomputeProfileTargets({
      ...profile,
      heightCm,
      weightKg,
      targetWeightKg,
      goal,
      dietaryPreference: diet,
      customCalories: null,
      dailyBurnTarget: undefined,
      profileConfigured: true
    });
    onSaveProfile(resetProfile);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const categoryColor =
    category === 'Normal'
      ? 'text-emerald-600'
      : category === 'Underweight'
        ? 'text-cyan-600'
        : category === 'Overweight'
          ? 'text-amber-600'
          : 'text-rose-600';

  return (
    <div className="glass-card rounded-[28px] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[15px] sm:text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
            BMI &amp; Calorie Planner
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Healthy range:{' '}
            <span className="font-mono-num font-semibold text-slate-700">
              {healthyRangeKg[0]} – {healthyRangeKg[1]} kg
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetAuto}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-semibold"
            title="Reset to auto Mifflin-St Jeor targets"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            Auto
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full neu-btn-primary text-xs font-semibold transition-all"
          >
            <Check className="w-3.5 h-3.5" />
            {savedNotice ? 'Diet Plan Saved!' : 'Fix My Diet & Save'}
          </button>
        </div>
      </div>

      {/* Top Row: BMI Gauge + Live Biometric Inputs */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="inset-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-slate-500">Current BMI</div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-3xl font-bold font-mono-num text-slate-900">{bmi}</span>
                <span className={`text-xs font-bold ${categoryColor}`}>{category}</span>
              </div>
              <div className="text-[10px] font-mono-num text-slate-500 mt-0.5">
                {weightKg} kg ÷ ({(heightCm / 100).toFixed(2)} m)² = {bmi}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-500">Healthy Weight</div>
              <div className="text-xs font-mono-num font-bold text-emerald-600">
                {healthyRangeKg[0]} – {healthyRangeKg[1]} kg
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Target BMI: <span className="font-mono-num font-semibold text-blue-600">{targetBmi}</span>
              </div>
            </div>
          </div>

          {/* WHO BMI Bar (exact breakpoints matching 15–35 scale) */}
          <div className="space-y-1.5">
            <div className="relative h-3 rounded-full overflow-hidden flex">
              <div className="w-[17.5%] bg-cyan-400" title="Underweight (<18.5)" />
              <div className="w-[32.5%] bg-emerald-400" title="Normal (18.5-24.9)" />
              <div className="w-[25%] bg-amber-400" title="Overweight (25-29.9)" />
              <div className="w-[25%] bg-rose-400" title="Obese (30+)" />
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-blue-600 shadow-md transition-all"
                style={{ left: `${bmiMarkerPct}%` }}
              />
            </div>
            <div className="relative h-4 text-[10px] font-mono-num text-slate-500">
              <span className="absolute left-0">15</span>
              <span className="absolute left-[17.5%] -translate-x-1/2">18.5</span>
              <span className="absolute left-1/2 -translate-x-1/2">25</span>
              <span className="absolute left-[75%] -translate-x-1/2">30</span>
              <span className="absolute right-0">35+</span>
            </div>
          </div>

          {/* Height / Weight / Target Weight Inputs */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <label className="text-[11px] font-semibold text-slate-500">
                  {heightUnit === 'cm' ? 'Height (cm)' : 'Ft / In'}
                </label>
                <button
                  type="button"
                  onClick={() => setHeightUnit((u) => (u === 'cm' ? 'ft' : 'cm'))}
                  className="text-[10px] font-semibold text-blue-600 hover:underline"
                  title="Switch height unit between cm and ft/in"
                >
                  {heightUnit === 'cm' ? 'ft/in' : 'cm'}
                </button>
              </div>
              {heightUnit === 'cm' ? (
                <NumericInput
                  allowDecimal
                  min={100}
                  max={240}
                  value={heightCm}
                  fallback={170}
                  onValueChange={(next) => updateBodyMetric(next, weightKg)}
                  className="w-full px-2.5 py-2 rounded-xl neu-input text-xs font-mono-num font-semibold text-slate-900 text-center"
                />
              ) : (
                <div className="grid grid-cols-2 gap-1">
                  <NumericInput
                    min={3}
                    max={8}
                    value={feet}
                    fallback={5}
                    onValueChange={(nextFt) => updateBodyMetric(feetInchesToCm(nextFt, inches), weightKg)}
                    className="w-full px-1.5 py-2 rounded-xl neu-input text-xs font-mono-num font-semibold text-slate-900 text-center"
                    aria-label="Height feet"
                  />
                  <NumericInput
                    allowDecimal
                    min={0}
                    max={11.9}
                    value={inches}
                    fallback={0}
                    onValueChange={(nextIn) => updateBodyMetric(feetInchesToCm(feet, nextIn), weightKg)}
                    className="w-full px-1.5 py-2 rounded-xl neu-input text-xs font-mono-num font-semibold text-slate-900 text-center"
                    aria-label="Height inches"
                  />
                </div>
              )}
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500 block mb-1">Weight (kg)</label>
              <NumericInput
                allowDecimal
                min={30}
                max={250}
                value={weightKg}
                fallback={70}
                onValueChange={(next) => updateBodyMetric(heightCm, next)}
                className="w-full px-2.5 py-2 rounded-xl neu-input text-xs font-mono-num font-semibold text-slate-900 text-center"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500 block mb-1">Goal (kg)</label>
              <NumericInput
                allowDecimal
                min={30}
                max={250}
                value={targetWeightKg}
                fallback={68}
                onValueChange={setTargetWeightKg}
                className="w-full px-2.5 py-2 rounded-xl neu-input text-xs font-mono-num font-semibold text-blue-600 text-center"
              />
            </div>
          </div>
        </div>

        {/* Diet Mode & Goal Presets */}
        <div className="inset-surface rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-blue-600" />
              Choose Goal Preset (Auto-Balances Eat & Burn)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'shred' as FitnessGoal, label: 'Fat Loss' },
                { id: 'recomp' as FitnessGoal, label: 'Recomp' },
                { id: 'maintenance' as FitnessGoal, label: 'Maintain' },
                { id: 'build_muscle' as FitnessGoal, label: 'Muscle Gain' }
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-semibold transition-all ${
                    goal === p.id ? 'neu-btn-primary' : 'neu-btn-soft text-slate-600'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-slate-500 block mb-1">Diet Style</label>
              <select
                value={diet}
                onChange={(e) => setDiet(e.target.value as DietaryPreference)}
                className="w-full px-3 py-2 rounded-xl bg-white/80 border border-slate-200 text-xs font-semibold text-slate-800"
              >
                <option value="balanced">Balanced (30P / 45C / 25F)</option>
                <option value="high_protein">High Protein (35P / 40C / 25F)</option>
                <option value="low_carb">Low Carb (35P / 25C / 40F)</option>
                <option value="keto">Keto (25P / 5C / 70F)</option>
                <option value="vegetarian">Vegetarian (28P / 48C / 24F)</option>
                <option value="eggetarian">Eggetarian (28P / 48C / 24F)</option>
                <option value="vegan">Vegan (28P / 48C / 24F)</option>
                <option value="mediterranean">Mediterranean (28P / 44C / 28F)</option>
              </select>
            </div>
            <div className="rounded-xl bg-white/70 border border-white px-3 py-2 flex flex-col justify-center">
              <div className="text-[10px] text-slate-500">Resting BMR · Activity TDEE</div>
              <div className="text-xs font-mono-num font-bold text-slate-800 mt-0.5">
                {bmr} kcal · {tdeeFromActivity} kcal
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Calories to Eat vs Calories to Burn Sliders */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Calories to Eat */}
        <div className="inset-surface rounded-2xl p-5 space-y-3 touch-pan-y">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Utensils className="w-4 h-4 text-blue-600" />
              Calories to Eat
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEatCalories((c) => Math.max(1200, c - 50))}
                className="w-7 h-7 rounded-full neu-btn-soft text-xs font-bold text-slate-700"
                aria-label="Decrease target calories"
              >
                -
              </button>
              <span className="text-sm sm:text-base font-bold font-mono-num text-blue-600 min-w-[78px] text-center">
                {eatCalories} kcal
              </span>
              <button
                type="button"
                onClick={() => setEatCalories((c) => Math.min(4000, c + 50))}
                className="w-7 h-7 rounded-full neu-btn-soft text-xs font-bold text-slate-700"
                aria-label="Increase target calories"
              >
                +
              </button>
            </div>
          </div>
          <input
            type="range"
            min={1200}
            max={4000}
            step={50}
            value={eatCalories}
            onChange={(e) => setEatCalories(Number(e.target.value))}
            className="w-full accent-blue-600 touch-pan-y"
          />
          {isShredSurplusWarning && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-800 flex items-center justify-between gap-2">
              <span>Target is at/above daily burn for Fat Loss.</span>
              <button
                type="button"
                onClick={() => applyPreset('shred')}
                className="font-semibold text-blue-600 underline shrink-0"
              >
                Auto Fat Loss
              </button>
            </div>
          )}
          <div className="grid grid-cols-4 gap-1.5 text-center pt-1">
            <div className="rounded-xl bg-white/75 py-1.5">
              <div className="text-xs font-mono-num font-bold text-blue-600">{macros.proteinGrams}g</div>
              <div className="text-[10px] text-slate-500">Protein</div>
            </div>
            <div className="rounded-xl bg-white/75 py-1.5">
              <div className="text-xs font-mono-num font-bold text-indigo-600">{macros.carbsGrams}g</div>
              <div className="text-[10px] text-slate-500">Carbs</div>
            </div>
            <div className="rounded-xl bg-white/75 py-1.5">
              <div className="text-xs font-mono-num font-bold text-cyan-600">{macros.fatGrams}g</div>
              <div className="text-[10px] text-slate-500">Fat</div>
            </div>
            <div className="rounded-xl bg-white/75 py-1.5">
              <div className="text-xs font-mono-num font-bold text-emerald-600">{macros.fiberGrams}g</div>
              <div className="text-[10px] text-slate-500">Fiber</div>
            </div>
          </div>
        </div>

        {/* Calories to Burn */}
        <div className="inset-surface rounded-2xl p-5 space-y-3 touch-pan-y">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-cyan-600" />
              Calories to Burn
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setBurnCalories((b) => Math.max(0, b - 25))}
                className="w-7 h-7 rounded-full neu-btn-soft text-xs font-bold text-slate-700"
                aria-label="Decrease burn calories"
              >
                -
              </button>
              <span className="text-sm sm:text-base font-bold font-mono-num text-cyan-600 min-w-[70px] text-center">
                {burnCalories} kcal
              </span>
              <button
                type="button"
                onClick={() => setBurnCalories((b) => Math.min(1000, b + 25))}
                className="w-7 h-7 rounded-full neu-btn-soft text-xs font-bold text-slate-700"
                aria-label="Increase burn calories"
              >
                +
              </button>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            step={25}
            value={burnCalories}
            onChange={(e) => setBurnCalories(Number(e.target.value))}
            className="w-full accent-cyan-500 touch-pan-y"
          />
          <div className="text-[11px] text-slate-500 space-y-1 pt-1">
            <div>
              Total Daily Burn: <span className="font-mono-num font-bold text-slate-800">{totalDailyBurn} kcal</span>{' '}
              <span className="text-[10px]">({sedentaryBurn} base + {burnCalories} exercise)</span>
            </div>
            <div>
              Approx. activity: <span className="font-semibold text-slate-700">~{Math.round(burnCalories / 8)} min brisk walk / training</span>
            </div>
          </div>
        </div>

        {/* Net Balance & Goal Forecast */}
        <div className="inset-surface rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="text-xs font-bold text-slate-800">Daily Net Balance</div>
            <div
              className={`text-2xl font-bold font-mono-num mt-1 ${
                netBalance < 0 ? 'text-emerald-600' : netBalance > 0 ? 'text-blue-600' : 'text-slate-800'
              }`}
            >
              {netBalance > 0 ? `+${netBalance}` : netBalance} kcal/day
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {netBalance < 0
                ? `Calorie deficit (${Math.abs(weeklyChangeKg)} kg/week loss)`
                : netBalance > 0
                  ? `Calorie surplus (+${weeklyChangeKg} kg/week gain)`
                  : 'Maintenance equilibrium'}
            </div>
          </div>

          <div className="rounded-xl bg-white/75 px-3.5 py-2.5 text-xs text-slate-600">
            {weightDelta === 0 ? (
              <span>You are already at your target weight ({targetWeightKg} kg).</span>
            ) : estimatedWeeks ? (
              <span>
                Estimated <strong className="font-mono-num text-blue-600">{estimatedWeeks} weeks</strong> to reach{' '}
                <strong className="font-mono-num">{targetWeightKg} kg</strong>.
              </span>
            ) : (
              <span>
                Adjust Eat or Burn to align your deficit/surplus with your {targetWeightKg} kg goal.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
