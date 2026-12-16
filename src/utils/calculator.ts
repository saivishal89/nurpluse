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

export function getGoalCalorieMultiplier(goal: FitnessGoal, bmi?: number): number {
  const hasBmi = typeof bmi === 'number' && Number.isFinite(bmi);
  if (goal === 'shred') {
    if (hasBmi && bmi < 18.5) return 1.0; // Protect underweight users from deficit
    if (hasBmi && bmi >= 30) return 0.75; // Stronger deficit for BMI >= 30
    if (hasBmi && bmi >= 25) return 0.78; // ~22% deficit for Overweight (BMI 25-29.9)
    if (hasBmi && bmi < 25) return 0.86;  // Gentle ~14% deficit when already Normal BMI
    return 0.78;
  }
  if (goal === 'recomp') {
    if (hasBmi && bmi >= 25) return 0.90;
    if (hasBmi && bmi < 18.5) return 1.05;
    return 0.97;
  }
  if (goal === 'build_muscle') {
    if (hasBmi && bmi < 18.5) return 1.15;
    if (hasBmi && bmi >= 25) return 1.05;
    return 1.10;
  }
  if (goal === 'endurance') {
    return hasBmi && bmi >= 30 ? 1.0 : 1.05;
  }
  if (goal === 'maintenance' || goal === 'general_wellness') {
    if (hasBmi && bmi < 18.5) return 1.08;
    return 1.0;
  }
  return GOAL_MULTIPLIERS[goal] ?? 1.0;
}

export function calculateTargetCalories(
  tdee: number,
  goal: FitnessGoal,
  gender: Gender,
  bmi?: number
): number {
  const multiplier = getGoalCalorieMultiplier(goal, bmi);
  const raw = Math.round(tdee * multiplier);
  if (goal === 'shred') {
    const floor = gender === 'female' ? 1200 : 1450;
    return Math.max(raw, floor);
  }
  return Math.max(raw, 1200);
}

export function calculateAdjustedWeightKg(weightKg: number, heightCm: number): number {
  const safeWeight = Math.min(Math.max(Number(weightKg) || 70, 30), 300);
  const safeHeightM = Math.min(Math.max(Number(heightCm) || 170, 100), 250) / 100;
  const healthyMaxKg = 24.9 * safeHeightM * safeHeightM;
  if (safeWeight > healthyMaxKg) {
    // Clinical Adjusted Body Weight (AjBW) prevents over-prescribing protein on higher BMIs
    return Number((healthyMaxKg + (safeWeight - healthyMaxKg) * 0.25).toFixed(1));
  }
  return safeWeight;
}

export function getMacroSplits(diet: DietaryPreference, goal: FitnessGoal) {
  if (diet === 'keto') return { protein: 0.25, carbs: 0.05, fat: 0.70 };
  if (diet === 'low_carb') return { protein: 0.30, carbs: 0.25, fat: 0.45 };
  if (diet === 'high_protein') return { protein: 0.35, carbs: 0.40, fat: 0.25 };
  if (diet === 'vegan' || diet === 'vegetarian' || diet === 'eggetarian') {
    return { protein: 0.25, carbs: 0.50, fat: 0.25 };
  }
  if (diet === 'mediterranean') return { protein: 0.25, carbs: 0.45, fat: 0.30 };
  // Balanced diet adapts gently by goal while preserving carbohydrate balance
  if (goal === 'shred') return { protein: 0.30, carbs: 0.45, fat: 0.25 };
  if (goal === 'build_muscle') return { protein: 0.28, carbs: 0.47, fat: 0.25 };
  return { protein: 0.25, carbs: 0.50, fat: 0.25 };
}

export function calculateMacros(
  targetCalories: number,
  diet: DietaryPreference,
  goal: FitnessGoal,
  weightKg = 70,
  heightCm = 172,
  gender: Gender = 'male'
) {
  const safeCalories = Math.min(Math.max(Math.round(Number(targetCalories) || 2000), 1200), 5000);
  const splits = getMacroSplits(diet, goal);
  const refWeightKg = calculateAdjustedWeightKg(weightKg, heightCm);

  let targetProteinPerKg = 1.4;
  if (diet === 'high_protein') {
    targetProteinPerKg = goal === 'shred' || goal === 'build_muscle' ? 2.1 : 1.9;
  } else if (diet === 'keto' || diet === 'low_carb') {
    targetProteinPerKg = goal === 'shred' || goal === 'build_muscle' ? 1.7 : 1.5;
  } else if (diet === 'vegan' || diet === 'vegetarian' || diet === 'eggetarian') {
    targetProteinPerKg = goal === 'shred' || goal === 'build_muscle' ? 1.6 : 1.4;
  } else {
    targetProteinPerKg =
      goal === 'shred' || goal === 'build_muscle'
        ? 1.8
        : goal === 'recomp'
          ? 1.65
          : 1.45;
  }

  const splitProteinGrams = Math.round((safeCalories * splits.protein) / 4);
  const weightProteinGrams = Math.round(refWeightKg * targetProteinPerKg);
  const minProteinGrams = Math.max(Math.round(refWeightKg * 1.0), Math.round((safeCalories * 0.16) / 4));
  const maxProteinGrams = Math.min(Math.round(refWeightKg * 2.2), Math.round((safeCalories * 0.36) / 4));
  const preferredProtein =
    diet === 'high_protein'
      ? Math.round((weightProteinGrams + splitProteinGrams) / 2)
      : weightProteinGrams;
  const proteinGrams = Math.min(
    Math.max(preferredProtein, minProteinGrams),
    Math.max(minProteinGrams, maxProteinGrams)
  );

  const fiberCap = gender === 'female' ? 32 : 38;
  const baseFiberGrams = Math.min(fiberCap, Math.max(25, Math.round((safeCalories / 1000) * 14)));

  if (diet === 'keto') {
    const carbsGrams = Math.min(45, Math.max(20, Math.round((safeCalories * 0.06) / 4)));
    const remainingForFat = Math.max(0, safeCalories - proteinGrams * 4 - carbsGrams * 4);
    const fatGrams = Math.max(30, Math.round(remainingForFat / 9));
    return {
      proteinGrams,
      carbsGrams,
      fatGrams,
      fiberGrams: Math.min(carbsGrams, Math.max(15, Math.round(baseFiberGrams * 0.8)))
    };
  }

  if (diet === 'low_carb') {
    const carbsGrams = Math.max(50, Math.round((safeCalories * splits.carbs) / 4));
    const minFatGrams = Math.round(refWeightKg * 0.65);
    const remainingForFat = Math.max(minFatGrams * 9, safeCalories - proteinGrams * 4 - carbsGrams * 4);
    const fatGrams = Math.round(remainingForFat / 9);
    const adjustedCarbs = Math.max(
      40,
      Math.round((safeCalories - proteinGrams * 4 - fatGrams * 9) / 4)
    );
    return {
      proteinGrams,
      carbsGrams: adjustedCarbs,
      fatGrams,
      fiberGrams: Math.min(baseFiberGrams, adjustedCarbs)
    };
  }

  const minFatGrams = Math.round(Math.max(refWeightKg * 0.6, (safeCalories * 0.2) / 9));
  const maxFatGrams = Math.round((safeCalories * 0.35) / 9);
  const fatGrams = Math.min(
    Math.max(Math.round((safeCalories * splits.fat) / 9), minFatGrams),
    Math.max(minFatGrams, maxFatGrams)
  );
  const remainingForCarbs = Math.max(200, safeCalories - proteinGrams * 4 - fatGrams * 9);
  const carbsGrams = Math.round(remainingForCarbs / 4);

  return {
    proteinGrams,
    carbsGrams,
    fatGrams,
    fiberGrams: Math.min(baseFiberGrams, carbsGrams)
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
  const { bmi, category } = calculateBMI(profile.weightKg, profile.heightCm);
  const computedCalories = calculateTargetCalories(tdee, profile.goal, profile.gender, bmi);
  const validCustom =
    typeof profile.customCalories === 'number' &&
    Number.isFinite(profile.customCalories) &&
    profile.customCalories >= 1200 &&
    profile.customCalories <= 4500;
  const targetCalories = validCustom ? Math.round(profile.customCalories as number) : computedCalories;
  const macros = calculateMacros(
    targetCalories,
    profile.dietaryPreference,
    profile.goal,
    profile.weightKg,
    profile.heightCm,
    profile.gender
  );
  const waterTargetMl = calculateWaterTargetMl(profile.weightKg, profile.activityLevel);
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
    const contradictsRecomp = stored.goal === 'recomp' && customCalories > tdee * 1.05;
    const contradictsBounds = customCalories < 1200 || customCalories > 4200 || customCalories > tdee * 1.25;
    if (!Number.isFinite(customCalories) || contradictsShred || contradictsRecomp || contradictsBounds) {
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
