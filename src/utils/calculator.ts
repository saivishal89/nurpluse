import {
  ActivityLevel,
  DietaryPreference,
  FitnessGoal,
  Gender,
  UserProfile
} from '../types';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9
};

const GOAL_MULTIPLIERS: Record<FitnessGoal, number> = {
  shred: 0.78,
  build_muscle: 1.12,
  recomp: 0.95,
  endurance: 1.05,
  maintenance: 1.0,
  general_wellness: 1.0
};

export function calculateBMR(weightKg: number, heightCm: number, age: number, gender: Gender): number {
  const safeWeight = Math.min(Math.max(weightKg, 30), 300);
  const safeHeight = Math.min(Math.max(heightCm, 100), 250);
  const safeAge = Math.min(Math.max(age, 13), 100);

  const base = 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge;
  if (gender === 'male') return Math.round(base + 5);
  if (gender === 'female') return Math.round(base - 161);
  return Math.round(base - 78);
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * (ACTIVITY_MULTIPLIERS[activityLevel] ?? 1.55));
}

export function calculateTargetCalories(tdee: number, goal: FitnessGoal, gender: Gender): number {
  const raw = Math.round(tdee * (GOAL_MULTIPLIERS[goal] ?? 1.0));
  if (goal === 'shred') {
    const floor = gender === 'female' ? 1200 : 1450;
    return Math.max(raw, floor);
  }
  return Math.max(raw, 1200);
}

export function getMacroSplits(diet: DietaryPreference, goal: FitnessGoal) {
  if (diet === 'keto') return { protein: 0.25, carbs: 0.05, fat: 0.70 };
  if (diet === 'high_protein' || goal === 'shred' || goal === 'build_muscle') {
    return { protein: 0.35, carbs: 0.40, fat: 0.25 };
  }
  if (diet === 'low_carb') return { protein: 0.35, carbs: 0.25, fat: 0.40 };
  if (diet === 'vegan' || diet === 'vegetarian' || diet === 'eggetarian') {
    return { protein: 0.28, carbs: 0.48, fat: 0.24 };
  }
  if (diet === 'mediterranean') return { protein: 0.28, carbs: 0.44, fat: 0.28 };
  return { protein: 0.30, carbs: 0.45, fat: 0.25 };
}

export function calculateMacros(
  targetCalories: number,
  diet: DietaryPreference,
  goal: FitnessGoal
) {
  const splits = getMacroSplits(diet, goal);
  const proteinGrams = Math.round((targetCalories * splits.protein) / 4);

  if (diet === 'keto') {
    const carbsGrams = Math.round((targetCalories * splits.carbs) / 4);
    const remainingForFat = Math.max(0, targetCalories - proteinGrams * 4 - carbsGrams * 4);
    const fatGrams = Math.max(20, Math.round(remainingForFat / 9));
    return {
      proteinGrams,
      carbsGrams,
      fatGrams,
      fiberGrams: Math.max(25, Math.round((targetCalories / 1000) * 14))
    };
  }

  const fatGrams = Math.round((targetCalories * splits.fat) / 9);
  const remainingForCarbs = Math.max(0, targetCalories - proteinGrams * 4 - fatGrams * 9);
  const carbsGrams = Math.round(remainingForCarbs / 4);

  return {
    proteinGrams,
    carbsGrams,
    fatGrams,
    fiberGrams: Math.max(25, Math.round((targetCalories / 1000) * 14))
  };
}

export function calculateWaterTargetMl(weightKg: number, activityLevel: ActivityLevel): number {
  const baseLiters = weightKg * 0.033;
  const bonusLiters =
    activityLevel === 'moderate' || activityLevel === 'active' || activityLevel === 'very_active'
      ? 0.5
      : 0;
  const totalLiters = Math.max(2.0, Math.round((baseLiters + bonusLiters) * 4) / 4);
  return Math.round(totalLiters * 1000);
}

export function cmToFeetInches(heightCm: number): { feet: number; inches: number } {
  const safeCm = Math.min(Math.max(Number(heightCm) || 170, 100), 250);
  const totalInches = safeCm / 2.54;
  let feet = Math.floor(totalInches / 12);
  let inches = Number((totalInches - feet * 12).toFixed(1));
  if (inches >= 12) {
    feet += 1;
    inches = 0;
  }
  return { feet, inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  const safeFeet = Math.min(Math.max(Number(feet) || 0, 3), 8);
  const safeInches = Math.min(Math.max(Number(inches) || 0, 0), 11.9);
  const cm = (safeFeet * 12 + safeInches) * 2.54;
  return Number(Math.min(Math.max(cm, 100), 250).toFixed(1));
}

export function calculateBMI(weightKg: number, heightCm: number): {
  bmi: number;
  category: UserProfile['bmiCategory'];
  healthyRangeKg: [number, number];
} {
  const safeWeight = Math.min(Math.max(Number(weightKg) || 70, 25), 350);
  const safeHeightCm = Math.min(Math.max(Number(heightCm) || 170, 100), 250);
  const heightM = safeHeightCm / 100;
  const bmi = Number((safeWeight / (heightM * heightM)).toFixed(1));

  let category: UserProfile['bmiCategory'] = 'Normal';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obese';

  const minHealthy = Math.round(18.5 * heightM * heightM * 10) / 10;
  const maxHealthy = Math.round(24.9 * heightM * heightM * 10) / 10;

  return { bmi, category, healthyRangeKg: [minHealthy, maxHealthy] };
}

export function recomputeProfileTargets(profile: UserProfile): UserProfile {
  const bmr = calculateBMR(profile.weightKg, profile.heightCm, profile.age, profile.gender);
  const tdee = calculateTDEE(bmr, profile.activityLevel);
  const computedCalories = calculateTargetCalories(tdee, profile.goal, profile.gender);
  const validCustom =
    typeof profile.customCalories === 'number' &&
    Number.isFinite(profile.customCalories) &&
    profile.customCalories >= 1200 &&
    profile.customCalories <= 4500;
  const targetCalories = validCustom ? Math.round(profile.customCalories as number) : computedCalories;
  const macros = calculateMacros(targetCalories, profile.dietaryPreference, profile.goal);
  const waterTargetMl = calculateWaterTargetMl(profile.weightKg, profile.activityLevel);
  const { bmi, category } = calculateBMI(profile.weightKg, profile.heightCm);
  const dailyBurnTarget =
    typeof profile.dailyBurnTarget === 'number' && Number.isFinite(profile.dailyBurnTarget) && profile.dailyBurnTarget >= 0
      ? Math.round(profile.dailyBurnTarget)
      : Math.max(0, tdee - Math.round(bmr * 1.2));

  return {
    ...profile,
    bmr,
    tdee,
    targetCalories,
    ...macros,
    waterTargetMl,
    dailyBurnTarget,
    bmi,
    bmiCategory: category
  };
}

export function sanitizeAndRecomputeProfile(stored: UserProfile): UserProfile {
  const safeAge = Number.isFinite(stored.age) ? Math.min(Math.max(stored.age, 13), 100) : 25;
  const safeHeight = Number.isFinite(stored.heightCm) ? Math.min(Math.max(stored.heightCm, 100), 250) : 172;
  const safeWeight = Number.isFinite(stored.weightKg) ? Math.min(Math.max(stored.weightKg, 30), 300) : 70;
  const safeTargetWeight = Number.isFinite(stored.targetWeightKg)
    ? Math.min(Math.max(stored.targetWeightKg, 30), 300)
    : safeWeight;

  const bmr = calculateBMR(safeWeight, safeHeight, safeAge, stored.gender || 'male');
  const tdee = calculateTDEE(bmr, stored.activityLevel || 'moderate');

  // Clear contradictory custom calorie overrides (e.g. accidental 3900 kcal on a Shred goal)
  let customCalories = stored.customCalories ?? null;
  let dailyBurnTarget = stored.dailyBurnTarget;
  if (typeof customCalories === 'number') {
    const contradictsShred = stored.goal === 'shred' && customCalories > tdee;
    const contradictsBounds = customCalories < 1200 || customCalories > 4500 || customCalories > tdee * 1.45;
    if (!Number.isFinite(customCalories) || contradictsShred || contradictsBounds) {
      customCalories = null;
      dailyBurnTarget = undefined;
    }
  }

  const inferredConfigured =
    typeof stored.profileConfigured === 'boolean'
      ? stored.profileConfigured
      : safeWeight !== 70 ||
        safeHeight !== 172 ||
        safeAge !== 25 ||
        stored.goal !== 'recomp' ||
        stored.dietaryPreference !== 'balanced';

  return recomputeProfileTargets({
    ...stored,
    age: safeAge,
    heightCm: safeHeight,
    weightKg: safeWeight,
    targetWeightKg: safeTargetWeight,
    customCalories,
    dailyBurnTarget,
    profileConfigured: inferredConfigured
  });
}
