import { useEffect, useState } from 'react';
import { CalendarDays, CheckSquare, Loader2, RefreshCw, ShoppingCart, Sparkles, Square, Timer } from 'lucide-react';
import { PlannedMeal, UserProfile, WeeklyMealPlan } from '../types';
import { fetchApiJson, sanitizeErrorMessage } from '../utils/api';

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
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApiJson<WeeklyMealPlan>(
        '/api/generate-meal-plan',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profile })
        },
        40_000
      );
      onUpdateMealPlan(data);
      setSelectedDayIndex(0);
    } catch (err) {
      setError(
        sanitizeErrorMessage(
          err instanceof Error ? err.message : '',
          'Could not generate meal plan. Please tap Retry.'
        )
      );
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

  const totalGrocery = mealPlan.groceryList.reduce((acc, c) => acc + c.items.length, 0);
  const checkedGrocery = mealPlan.groceryList.reduce(
    (acc, c) => acc + c.items.filter((i) => i.checked).length,
    0
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header & Regenerate */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-blue-600" />
            Meals &amp; Prep
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 capitalize">
            7-day {profile.targetCalories} kcal · {mealPlan.dietaryMode.replace('_', ' ')}
          </p>
        </div>
        <button
          onClick={regeneratePlan}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full neu-btn-primary text-xs font-semibold disabled:opacity-50 shrink-0"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {loading ? 'Generating...' : 'Regenerate AI Plan'}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            onClick={regeneratePlan}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-100 text-rose-700 font-semibold shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      )}

      {/* Horizontal Scrollable 7-Day Pill Selector */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {mealPlan.days.map((d, idx) => (
          <button
            key={d.day}
            onClick={() => setSelectedDayIndex(idx)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
              idx === selectedDayIndex ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-700'
            }`}
          >
            {d.day.slice(0, 3)}
          </button>
        ))}
      </div>

      {/* Day Meals */}
      {activeDay && (
        <div className="grid md:grid-cols-2 gap-3.5 sm:gap-4">
          {activeDay.meals.map((meal) => (
            <article key={meal.id} className="glass-card rounded-[28px] p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inset-surface rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                    {meal.type} · {meal.prepTimeMinutes} min
                  </span>
                  <h4 className="font-semibold text-[15px] text-slate-900 mt-1.5">{meal.name}</h4>
                </div>
                <button
                  onClick={() => onLogPlannedMeal(meal)}
                  className="px-3.5 py-1.5 rounded-full neu-btn-primary text-xs font-semibold shrink-0"
                >
                  Log
                </button>
              </div>
              <p className="text-xs font-mono-num font-semibold text-blue-600">
                {meal.calories} kcal · P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
              </p>
              <p className="text-xs text-slate-500">{meal.description}</p>
            </article>
          ))}
        </div>
      )}

      {/* Batch Timer & Grocery Checklist */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="glass-card rounded-[28px] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl inset-surface flex items-center justify-center text-blue-600">
                <Timer className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Batch Prep Timer</h3>
                <p className="text-xs text-slate-500">Keep cooking on schedule</p>
              </div>
            </div>
            <span className="text-2xl font-bold font-mono-num text-slate-900">
              {mins}:{secs}
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setTimerRunning((r) => !r)}
              className="flex-1 py-2 rounded-full neu-btn-primary text-xs font-semibold"
            >
              {timerRunning ? 'Pause' : 'Start Timer'}
            </button>
            <button
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(25 * 60);
              }}
              className="px-4 py-2 rounded-full neu-btn-soft text-xs font-semibold"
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

        <div className="lg:col-span-2 glass-card rounded-[28px] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-semibold text-slate-900 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-blue-600" />
              Grocery Checklist
            </h3>
            <span className="text-xs font-mono-num text-slate-500">
              {checkedGrocery} / {totalGrocery} checked
            </span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3.5">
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
