import {
  FoodLogEntry,
  Milestone,
  StreakState,
  UserProfile,
  WaterReminder,
  WeeklyMealPlan,
  WeeklyWorkoutPlan,
  WeightLogEntry
} from '../types';
import { recomputeProfileTargets } from '../utils/calculator';

export const DEFAULT_PROFILE: UserProfile = recomputeProfileTargets({
  name: 'Alex',
  age: 28,
  gender: 'male',
  heightCm: 175,
  weightKg: 76,
  targetWeightKg: 71,
  goal: 'recomp',
  activityLevel: 'moderate',
  equipment: 'full_gym',
  experienceLevel: 'intermediate',
  trainingSchedule: '4-5 days/week',
  dietaryPreference: 'high_protein',
  allergies: '',
  allergiesList: [],
  foodDislikes: '',
  cuisinePreference: 'Global & Indian Fusion',
  dailyBudget: 'Moderate',
  cookingTimeMinutes: 30,
  mealsPerDay: 4,
  bmr: 1729,
  tdee: 2680,
  targetCalories: 2546,
  proteinGrams: 223,
  carbsGrams: 255,
  fatGrams: 71,
  fiberGrams: 36,
  waterTargetMl: 3000,
  bmi: 24.8,
  bmiCategory: 'Normal'
});

const todayIso = new Date().toISOString().split('T')[0];

export const DEFAULT_FOOD_LOGS: FoodLogEntry[] = [
  {
    id: 'starter-breakfast',
    mealType: 'breakfast',
    name: 'Protein Oats & Berries Bowl',
    calories: 440,
    protein: 32,
    carbs: 54,
    fat: 10,
    fiber: 9,
    timestamp: `${todayIso}T08:30:00.000Z`,
    healthScore: 92,
    dietaryTags: ['High Protein', 'High Fiber'],
    source: 'verified_db'
  },
  {
    id: 'starter-lunch',
    mealType: 'lunch',
    name: 'Grilled Chicken & Quinoa Power Plate',
    calories: 610,
    protein: 52,
    carbs: 58,
    fat: 17,
    fiber: 8,
    timestamp: `${todayIso}T13:15:00.000Z`,
    healthScore: 95,
    dietaryTags: ['Lean Protein', 'Balanced'],
    source: 'verified_db'
  }
];

export const DEFAULT_WATER_REMINDERS: WaterReminder[] = [
  { id: 'wr-1', time: '09:00', label: 'Morning Hydration', enabled: true },
  { id: 'wr-2', time: '12:30', label: 'Pre-Lunch Glass', enabled: true },
  { id: 'wr-3', time: '16:00', label: 'Afternoon Refill', enabled: true },
  { id: 'wr-4', time: '20:30', label: 'Evening Wind-Down', enabled: false }
];

export const DEFAULT_WEIGHT_LOGS: WeightLogEntry[] = [
  { id: 'wl-1', date: '2026-11-15', weightKg: 78.4, bmi: 25.6, note: 'Baseline' },
  { id: 'wl-2', date: '2026-11-22', weightKg: 77.8, bmi: 25.4 },
  { id: 'wl-3', date: '2026-11-29', weightKg: 77.1, bmi: 25.2 },
  { id: 'wl-4', date: '2026-12-06', weightKg: 76.5, bmi: 25.0 },
  { id: 'wl-5', date: todayIso, weightKg: 76.0, bmi: 24.8, note: 'On track' }
];

export const DEFAULT_STREAKS: StreakState = {
  currentStreak: 5,
  longestStreak: 12,
  xp: 640,
  level: 4,
  lastActiveDate: todayIso,
  weeklyActiveDays: [true, true, true, true, true, false, false]
};

export const DEFAULT_MILESTONES: Milestone[] = [
  {
    id: 'ms-first-log',
    title: 'First Fuel Logged',
    description: 'Log your first meal in NutriPulse AI.',
    xpReward: 100,
    unlocked: true,
    unlockedAt: todayIso,
    icon: 'Flame'
  },
  {
    id: 'ms-hydration-hero',
    title: 'Hydration Hero',
    description: 'Reach 100% of your daily water target.',
    xpReward: 150,
    unlocked: false,
    icon: 'Droplets'
  },
  {
    id: 'ms-streak-7',
    title: '7-Day Consistency',
    description: 'Maintain a 7-day logging & activity streak.',
    xpReward: 300,
    unlocked: false,
    icon: 'Trophy'
  },
  {
    id: 'ms-ai-scanner',
    title: 'Visionary Eater',
    description: 'Scan a meal using the AI Food Photo Scanner.',
    xpReward: 150,
    unlocked: false,
    icon: 'Camera'
  },
  {
    id: 'ms-workout-complete',
    title: 'Iron Discipline',
    description: 'Complete all sets in a scheduled workout day.',
    xpReward: 200,
    unlocked: false,
    icon: 'Dumbbell'
  }
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const DEFAULT_MEAL_PLAN: WeeklyMealPlan = {
  id: 'starter-meal-plan',
  generatedAt: new Date().toISOString(),
  dietaryMode: 'high_protein',
  dailyTargetCalories: 2300,
  days: DAYS.map((day, idx) => ({
    day,
    totalCalories: 2260,
    totalProtein: 175,
    totalCarbs: 235,
    totalFat: 66,
    meals: [
      {
        id: `${day}-b`,
        type: 'breakfast',
        name: idx % 2 === 0 ? 'Greek Yogurt Parfait & Whey' : 'Masala Egg White Bhurji & Toast',
        description: 'High-protein morning starter with slow-digesting carbs.',
        prepTimeMinutes: 10,
        calories: 480,
        protein: 42,
        carbs: 48,
        fat: 12,
        fiber: 7,
        ingredients: ['Greek yogurt or egg whites', 'Rolled oats / sourdough', 'Berries', 'Chia seeds']
      },
      {
        id: `${day}-l`,
        type: 'lunch',
        name: idx % 2 === 0 ? 'Herb Grilled Chicken & Brown Rice Bowl' : 'Paneer Tikka Quinoa Salad',
        description: 'Balanced midday macro bowl with greens and complex carbs.',
        prepTimeMinutes: 20,
        calories: 690,
        protein: 54,
        carbs: 72,
        fat: 19,
        fiber: 10,
        ingredients: ['Chicken breast or paneer', 'Brown rice / quinoa', 'Bell peppers', 'Olive oil']
      },
      {
        id: `${day}-s`,
        type: 'snack',
        name: 'Roasted Almonds & Whey Shake',
        description: 'Quick afternoon protein bridge.',
        prepTimeMinutes: 3,
        calories: 320,
        protein: 30,
        carbs: 15,
        fat: 15,
        fiber: 4,
        ingredients: ['Whey isolate', 'Almonds', 'Water or almond milk']
      },
      {
        id: `${day}-d`,
        type: 'dinner',
        name: idx % 2 === 0 ? 'Baked Salmon, Sweet Potato & Broccoli' : 'Moong Dal Khichdi & Grilled Tofu',
        description: 'Nutrient-dense recovery dinner.',
        prepTimeMinutes: 25,
        calories: 770,
        protein: 49,
        carbs: 100,
        fat: 20,
        fiber: 12,
        ingredients: ['Salmon or tofu', 'Sweet potato / moong dal', 'Broccoli', 'Garlic & herbs']
      }
    ]
  })),
  batchPrepTips: [
    'Batch-cook 1.2 kg of chicken breast or marinate paneer cubes on Sunday evening.',
    'Pre-portion dry oats and nuts into 5 grab-and-go containers.',
    'Steam brown rice and quinoa ahead for 3-day freshness.'
  ],
  groceryList: [
    {
      category: 'Proteins',
      items: [
        { name: 'Chicken Breast / Paneer', quantity: '1.5 kg', checked: false },
        { name: 'Salmon Fillets / Tofu', quantity: '600 g', checked: false },
        { name: 'Eggs / Greek Yogurt', quantity: '12 pcs / 1 kg', checked: false }
      ]
    },
    {
      category: 'Produce',
      items: [
        { name: 'Broccoli & Bell Peppers', quantity: '4 heads / 5 pcs', checked: false },
        { name: 'Mixed Berries & Bananas', quantity: '500 g / 6 pcs', checked: false },
        { name: 'Sweet Potatoes', quantity: '1 kg', checked: false }
      ]
    },
    {
      category: 'Pantry & Grains',
      items: [
        { name: 'Rolled Oats & Brown Rice', quantity: '1 kg each', checked: false },
        { name: 'Yellow Moong Dal & Quinoa', quantity: '500 g each', checked: false }
      ]
    }
  ]
};

export const DEFAULT_WORKOUT_PLAN: WeeklyWorkoutPlan = {
  id: 'starter-workout-plan',
  generatedAt: new Date().toISOString(),
  splitName: 'Upper / Lower + Conditioning Split',
  days: [
    {
      day: 'Monday',
      focus: 'Upper Body Push & Pull',
      isRestDay: false,
      durationMinutes: 55,
      estimatedCaloriesBurned: 360,
      exercises: [
        { id: 'ex-1', name: 'Incline Dumbbell Press', sets: 4, reps: '8-10', restSeconds: 90, completedSets: 0 },
        { id: 'ex-2', name: 'Lat Pulldown / Pull-Ups', sets: 4, reps: '8-12', restSeconds: 90, completedSets: 0 },
        { id: 'ex-3', name: 'Seated Overhead Press', sets: 3, reps: '10-12', restSeconds: 75, completedSets: 0 },
        { id: 'ex-4', name: 'Cable Face Pulls', sets: 3, reps: '15', restSeconds: 60, completedSets: 0 }
      ]
    },
    {
      day: 'Tuesday',
      focus: 'Lower Body Strength',
      isRestDay: false,
      durationMinutes: 60,
      estimatedCaloriesBurned: 420,
      exercises: [
        { id: 'ex-5', name: 'Barbell Back Squat', sets: 4, reps: '6-8', restSeconds: 120, completedSets: 0 },
        { id: 'ex-6', name: 'Romanian Deadlift', sets: 3, reps: '8-10', restSeconds: 90, completedSets: 0 },
        { id: 'ex-7', name: 'Walking Lunges', sets: 3, reps: '12 / leg', restSeconds: 75, completedSets: 0 },
        { id: 'ex-8', name: 'Standing Calf Raises', sets: 4, reps: '15', restSeconds: 45, completedSets: 0 }
      ]
    },
    {
      day: 'Wednesday',
      focus: 'Active Recovery & Core Mobility',
      isRestDay: true,
      durationMinutes: 25,
      estimatedCaloriesBurned: 120,
      exercises: []
    },
    {
      day: 'Thursday',
      focus: 'Upper Body Hypertrophy',
      isRestDay: false,
      durationMinutes: 50,
      estimatedCaloriesBurned: 340,
      exercises: [
        { id: 'ex-9', name: 'Flat Bench Press', sets: 4, reps: '8-10', restSeconds: 90, completedSets: 0 },
        { id: 'ex-10', name: 'Single-Arm Dumbbell Row', sets: 3, reps: '10-12', restSeconds: 75, completedSets: 0 },
        { id: 'ex-11', name: 'Lateral Raises', sets: 4, reps: '12-15', restSeconds: 45, completedSets: 0 },
        { id: 'ex-12', name: 'Hammer Curls & Tricep Pushdowns', sets: 3, reps: '12', restSeconds: 60, completedSets: 0 }
      ]
    },
    {
      day: 'Friday',
      focus: 'Lower Body & Conditioning',
      isRestDay: false,
      durationMinutes: 55,
      estimatedCaloriesBurned: 410,
      exercises: [
        { id: 'ex-13', name: 'Leg Press', sets: 4, reps: '10-12', restSeconds: 90, completedSets: 0 },
        { id: 'ex-14', name: 'Seated Hamstring Curl', sets: 3, reps: '12', restSeconds: 60, completedSets: 0 },
        { id: 'ex-15', name: 'Hanging Leg Raises', sets: 3, reps: '12-15', restSeconds: 60, completedSets: 0 }
      ]
    },
    {
      day: 'Saturday',
      focus: 'Zone 2 Cardio & Core',
      isRestDay: false,
      durationMinutes: 40,
      estimatedCaloriesBurned: 310,
      exercises: [
        { id: 'ex-16', name: 'Incline Treadmill Walk / Cycling', sets: 1, reps: '30 min', restSeconds: 0, completedSets: 0 },
        { id: 'ex-17', name: 'Plank Holds', sets: 3, reps: '60 sec', restSeconds: 45, completedSets: 0 }
      ]
    },
    {
      day: 'Sunday',
      focus: 'Full Rest & Meal Prep',
      isRestDay: true,
      durationMinutes: 0,
      estimatedCaloriesBurned: 0,
      exercises: []
    }
  ]
};
