import { useEffect, useState } from 'react';
import { CalendarDays, CheckSquare, Loader2, RefreshCw, ShoppingCart, Sparkles, Square, Timer } from 'lucide-react';
import { PlannedMeal, UserProfile, WeeklyMealPlan } from '../types';
import { apiUrl } from '../utils/api';

interface MealPrepPlannerProps {
  profile: UserProfile;
  mealPlan: WeeklyMealPlan;
  onUpdateMealPlan: (plan: WeeklyMealPlan) => void;
  onLogPlannedMeal: (meal: PlannedMeal) => void;
}

export function MealPrepPlanner({
  profile,
  mealPlan,
  onUpdateMealPlan,
  onLogPlannedMeal
}: MealPrepPlannerProps) {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRunning((running) => {
        if (!running) return false;
        setTimerSeconds((s) => (s > 0 ? s - 1 : 0));
        return true;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const activeDay = mealPlan.days[selectedDayIndex] || mealPlan.days[0];

  const regeneratePlan = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/generate-meal-plan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      onUpdateMealPlan(data);
      setSelectedDayIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate meal plan.');
    } finally {
      setLoading(false);
    }
  };

  const toggleGroceryItem = (catIndex: number, itemIndex: number) => {
    const next: WeeklyMealPlan = {
      ...mealPlan,
      groceryList: mealPlan.groceryList.map((cat, ci) =>
        ci !== catIndex
          ? cat
          : {
              ...cat,
              items: cat.items.map((item, ii) =>
                ii === itemIndex ? { ...item, checked: !item.checked } : item
              )
            }
      )
    };
    onUpdateMealPlan(next);
  };

  const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const secs = String(timerSeconds % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-[28px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-blue-600" />
              7-Day AI Meal Prep Engine
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Mode: <span className="font-semibold text-blue-600">{mealPlan.dietaryMode.replace('_', ' ')}</span> · Target:{' '}
              <span className="font-mono-num font-semibold text-slate-800">{profile.targetCalories}</span> kcal/day
            </p>
          </div>
          <button
            onClick={regeneratePlan}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full neu-btn-primary text-xs font-semibold disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Generating 7-Day Plan...' : 'Regenerate with AI'}
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              onClick={regeneratePlan}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-100 text-rose-700 font-semibold"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        )}

        {/* Day Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
          {mealPlan.days.map((d, idx) => (
            <button
              key={d.day}
              onClick={() => setSelectedDayIndex(idx)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                idx === selectedDayIndex ? 'neu-btn-primary' : 'neu-btn-soft text-slate-600'
              }`}
            >
              {d.day}
            </button>
          ))}
        </div>

        {/* Day Meals */}
        {activeDay && (
          <div className="grid md:grid-cols-2 gap-4">
            {activeDay.meals.map((meal) => (
              <div key={meal.id} className="inset-surface rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full neu-btn-soft text-blue-600">
                      {meal.type}
                    </span>
                    <span className="text-xs font-mono-num text-slate-500">{meal.prepTimeMinutes} min</span>
                  </div>
                  <h4 className="font-bold text-slate-900 mt-2">{meal.name}</h4>
                  <p className="text-xs text-slate-500 mt-1">{meal.description}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                  <span className="text-xs font-mono-num text-slate-600">
                    <span className="text-blue-600 font-semibold">{meal.calories} kcal</span> · P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
                  </span>
                  <button
                    onClick={() => onLogPlannedMeal(meal)}
                    className="px-3 py-1 rounded-full neu-btn-primary text-xs font-semibold"
                  >
                    + Log
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Batch Timer & Grocery Checklist */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="glass-card rounded-[28px] p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Timer className="w-4 h-4 text-blue-600" />
            Batch-Cooking Timer
          </h3>
          <div className="text-4xl font-bold font-mono-num text-center text-slate-900 py-4 inset-surface rounded-2xl">
            {mins}:{secs}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setTimerRunning((r) => !r)}
              className="flex-1 py-2.5 rounded-full neu-btn-primary text-xs font-bold"
            >
              {timerRunning ? 'Pause' : 'Start'}
            </button>
            <button
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(25 * 60);
              }}
              className="px-4 py-2.5 rounded-full neu-btn-soft text-xs font-semibold"
            >
              Reset
            </button>
          </div>
          {mealPlan.batchPrepTips?.length > 0 && (
            <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
              {mealPlan.batchPrepTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-2 glass-card rounded-[28px] p-6">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <ShoppingCart className="w-4 h-4 text-blue-600" />
            Weekly Grocery Checklist
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            {mealPlan.groceryList.map((cat, ci) => (
              <div key={cat.category} className="inset-surface rounded-2xl p-4">
                <div className="text-xs font-bold text-blue-600 mb-2.5">{cat.category}</div>
                <div className="space-y-2">
                  {cat.items.map((item, ii) => (
                    <button
                      key={item.name}
                      onClick={() => toggleGroceryItem(ci, ii)}
                      className="w-full flex items-center justify-between text-left text-xs gap-2"
                    >
                      <span className="flex items-center gap-2 text-slate-700 font-medium">
                        {item.checked ? (
                          <CheckSquare className="w-4 h-4 text-blue-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className={item.checked ? 'line-through text-slate-400' : ''}>
                          {item.name}
                        </span>
                      </span>
                      <span className="font-mono-num text-slate-500 shrink-0">{item.quantity}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
