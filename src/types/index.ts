export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type FitnessGoal = 'shred' | 'build_muscle' | 'recomp' | 'endurance' | 'maintenance' | 'general_wellness';
export type DietaryPreference =
  | 'balanced'
  | 'high_protein'
  | 'low_carb'
  | 'keto'
  | 'vegetarian'
  | 'vegan'
  | 'eggetarian'
  | 'mediterranean';

export type EquipmentType = 'full_gym' | 'home_dumbbells' | 'bodyweight' | 'resistance_bands';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type ActiveTab =
  | 'dashboard'
  | 'coach'
  | 'scanner'
  | 'mealprep'
  | 'workout'
  | 'water'
  | 'streaks'
  | 'reports';

export interface UserProfile {
  name: string;
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  goal: FitnessGoal;
  activityLevel: ActivityLevel;
  equipment: EquipmentType;
  experienceLevel: ExperienceLevel;
  trainingSchedule: string;
  dietaryPreference: DietaryPreference;
  allergies: string;
  allergiesList: string[];
  foodDislikes: string;
  cuisinePreference: string;
  dailyBudget: string;
  cookingTimeMinutes: number;
  mealsPerDay: number;
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  waterTargetMl: number;
  dailyBurnTarget?: number;
  customCalories?: number | null;
  profileConfigured?: boolean;
  bmi: number;
  bmiCategory: 'Underweight' | 'Normal' | 'Overweight' | 'Obese';
}

export interface AnalyzedFoodItem {
  name: string;
  quantity?: number;
  unit?: string;
  portion: string;
  cookingMethod?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface FoodLogEntry {
  id: string;
  mealType: MealType;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  timestamp: string;
  photoUrl?: string;
  items?: AnalyzedFoodItem[];
  healthScore?: number;
  dietaryTags?: string[];
  nutritionInsights?: string;
  source?: 'ai_scan' | 'verified_db' | 'custom' | 'meal_plan';
}

export interface VerifiedFoodItem {
  id: string;
  name: string;
  category: string;
  servingSize: string;
  servingWeightGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  source: 'USDA FoodData Central' | 'ICMR-NIN';
  tags?: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  status: 'sending' | 'success' | 'error';
  citations?: string[];
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface PlannedMeal {
  id: string;
  type: MealType;
  name: string;
  description: string;
  prepTimeMinutes: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  ingredients: string[];
}

export interface DayMealPlan {
  day: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  meals: PlannedMeal[];
}

export interface GroceryCategory {
  category: string;
  items: {
    name: string;
    quantity: string;
    checked: boolean;
  }[];
}

export interface WeeklyMealPlan {
  id: string;
  generatedAt: string;
  dietaryMode: string;
  dailyTargetCalories: number;
  days: DayMealPlan[];
  batchPrepTips: string[];
  groceryList: GroceryCategory[];
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  notes?: string;
  completedSets: number;
}

export interface WorkoutDay {
  day: string;
  focus: string;
  isRestDay: boolean;
  durationMinutes: number;
  estimatedCaloriesBurned: number;
  exercises: WorkoutExercise[];
}

export interface WeeklyWorkoutPlan {
  id: string;
  generatedAt: string;
  splitName: string;
  days: WorkoutDay[];
}

export interface WaterLog {
  date: string;
  consumedMl: number;
  entries: { id: string; amountMl: number; timestamp: string }[];
}

export interface WaterReminder {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
}

export interface WeightLogEntry {
  id: string;
  date: string;
  weightKg: number;
  bmi: number;
  note?: string;
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  xp: number;
  level: number;
  lastActiveDate: string;
  weeklyActiveDays: boolean[];
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  unlocked: boolean;
  unlockedAt?: string;
  icon: string;
}

export interface NotificationSettings {
  settingsVersion?: number;
  enabled: boolean;
  soundEnabled: boolean;
  mealReminders: boolean;
  hydrationReminders: boolean;
  workoutReminders: boolean;
  breakfastTime: string;
  lunchTime: string;
  dinnerTime: string;
  workoutTime: string;
  hydrationIntervalMinutes: number;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type: 'meal' | 'hydration' | 'workout' | 'milestone' | 'system';
  timestamp: string;
  read: boolean;
}
