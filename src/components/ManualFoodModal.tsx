import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { FoodLogEntry, MealType, VerifiedFoodItem } from '../types';
import { VERIFIED_FOOD_DATABASE, scaleVerifiedFood } from '../data/verifiedFoodDatabase';
import { NumericInput } from './NumericInput';

interface ManualFoodModalProps {
  onAddFood: (entry: Omit<FoodLogEntry, 'id' | 'timestamp'>) => void;
  onClose: () => void;
}

export function ManualFoodModal({ onAddFood, onClose }: ManualFoodModalProps) {
  const [tab, setTab] = useState<'database' | 'custom'>('database');
  const [query, setQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<VerifiedFoodItem>(VERIFIED_FOOD_DATABASE[0]);
  const [grams, setGrams] = useState(VERIFIED_FOOD_DATABASE[0].servingWeightGrams);
  const [mealType, setMealType] = useState<MealType>('lunch');

  const [customName, setCustomName] = useState('');
  const [customCalories, setCustomCalories] = useState(350);
  const [customProtein, setCustomProtein] = useState(25);
  const [customCarbs, setCustomCarbs] = useState(35);
  const [customFat, setCustomFat] = useState(12);
  const [customFiber, setCustomFiber] = useState(5);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return VERIFIED_FOOD_DATABASE;
    return VERIFIED_FOOD_DATABASE.filter(
      (f) => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
    );
  }, [query]);

  const scaled = scaleVerifiedFood(selectedFood, grams);

  const handleSelectFood = (item: VerifiedFoodItem) => {
    setSelectedFood(item);
    setGrams(item.servingWeightGrams);
  };

  const submitVerified = () => {
    onAddFood({
      mealType,
      name: `${selectedFood.name} (${grams}g)`,
      calories: scaled.calories,
      protein: scaled.protein,
      carbs: scaled.carbs,
      fat: scaled.fat,
      fiber: scaled.fiber,
      dietaryTags: selectedFood.tags,
      source: 'verified_db'
    });
    onClose();
  };

  const submitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onAddFood({
      mealType,
      name: customName.trim(),
      calories: Number(customCalories) || 0,
      protein: Number(customProtein) || 0,
      carbs: Number(customCarbs) || 0,
      fat: Number(customFat) || 0,
      fiber: Number(customFiber) || 0,
      source: 'custom'
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card rounded-[28px] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Log Food</h2>
          <button onClick={onClose} className="p-2 rounded-full neu-btn-soft text-slate-500 hover:text-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
          <div className="grid grid-cols-2 gap-2 flex-1">
            <button
              type="button"
              onClick={() => setTab('database')}
              className={`h-9 px-3 rounded-full text-xs font-semibold truncate ${
                tab === 'database' ? 'neu-btn-primary' : 'neu-btn-soft text-slate-600'
              }`}
            >
              Verified DB
            </button>
            <button
              type="button"
              onClick={() => setTab('custom')}
              className={`h-9 px-3 rounded-full text-xs font-semibold truncate ${
                tab === 'custom' ? 'neu-btn-primary' : 'neu-btn-soft text-slate-600'
              }`}
            >
              Custom Entry
            </button>
          </div>
          <select
            value={mealType}
            onChange={(e) => setMealType(e.target.value as MealType)}
            className="h-9 px-3 rounded-full neu-input text-xs font-semibold sm:ml-auto"
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="snack">Snack</option>
            <option value="dinner">Dinner</option>
          </select>
        </div>

        {tab === 'database' ? (
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search chicken, paneer, dal, oats, salmon, idli..."
                className="w-full pl-9 pr-3 py-2 rounded-full neu-input text-sm"
              />
            </div>

            <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectFood(item)}
                  className={`w-full text-left p-3 rounded-2xl transition-all ${
                    selectedFood.id === item.id
                      ? 'neu-btn-primary'
                      : 'inset-surface text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <div className="flex justify-between text-sm font-semibold">
                    <span>{item.name}</span>
                    <span className="font-mono-num">{item.calories} kcal</span>
                  </div>
                  <div className={`text-[11px] mt-0.5 ${selectedFood.id === item.id ? 'text-blue-100' : 'text-slate-500'}`}>
                    {item.servingSize} · {item.source}
                  </div>
                </button>
              ))}
            </div>

            {/* Portion Slider */}
            <div className="inset-surface rounded-2xl p-4 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 font-medium">Portion Weight</span>
                <span className="font-mono-num font-bold text-blue-600">{grams} g</span>
              </div>
              <input
                type="range"
                min={10}
                max={500}
                step={5}
                value={grams}
                onChange={(e) => setGrams(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
              <div className="grid grid-cols-5 gap-2 text-center text-xs font-mono-num pt-1">
                <div><div className="text-blue-600 font-bold">{scaled.calories}</div><div className="text-[10px] text-slate-500">kcal</div></div>
                <div><div className="text-indigo-600 font-bold">{scaled.protein}g</div><div className="text-[10px] text-slate-500">P</div></div>
                <div><div className="text-slate-800 font-bold">{scaled.carbs}g</div><div className="text-[10px] text-slate-500">C</div></div>
                <div><div className="text-cyan-600 font-bold">{scaled.fat}g</div><div className="text-[10px] text-slate-500">F</div></div>
                <div><div className="text-emerald-600 font-bold">{scaled.fiber}g</div><div className="text-[10px] text-slate-500">Fiber</div></div>
              </div>
            </div>

            <button
              onClick={submitVerified}
              className="w-full py-2.5 rounded-full neu-btn-primary text-sm font-bold"
            >
              Add to Food Journal
            </button>
          </div>
        ) : (
          <form onSubmit={submitCustom} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Meal Name</label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Homemade Protein Smoothie"
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Calories</label>
                <NumericInput min={0} max={5000} value={customCalories} fallback={0} onValueChange={setCustomCalories} className="w-full px-3 py-2 rounded-2xl neu-input text-sm font-mono-num" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Protein (g)</label>
                <NumericInput allowDecimal min={0} max={500} value={customProtein} fallback={0} onValueChange={setCustomProtein} className="w-full px-3 py-2 rounded-2xl neu-input text-sm font-mono-num" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Carbs (g)</label>
                <NumericInput allowDecimal min={0} max={500} value={customCarbs} fallback={0} onValueChange={setCustomCarbs} className="w-full px-3 py-2 rounded-2xl neu-input text-sm font-mono-num" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Fat (g)</label>
                <NumericInput allowDecimal min={0} max={500} value={customFat} fallback={0} onValueChange={setCustomFat} className="w-full px-3 py-2 rounded-2xl neu-input text-sm font-mono-num" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Fiber (g)</label>
                <NumericInput allowDecimal min={0} max={200} value={customFiber} fallback={0} onValueChange={setCustomFiber} className="w-full px-3 py-2 rounded-2xl neu-input text-sm font-mono-num" />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-full neu-btn-primary text-sm font-bold">
              Log Custom Meal
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
