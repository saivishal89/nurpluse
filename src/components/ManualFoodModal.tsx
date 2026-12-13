import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { FoodLogEntry, MealType, VerifiedFoodItem } from '../types';
import { VERIFIED_FOOD_DATABASE, scaleVerifiedFood } from '../data/verifiedFoodDatabase';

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

  // Custom entry state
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
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">Log Food</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <button
            onClick={() => setTab('database')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'database' ? 'bg-[#ff5708] text-white' : 'bg-white/5 text-slate-300'
            }`}
          >
            Verified USDA / ICMR DB
          </button>
          <button
            onClick={() => setTab('custom')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'custom' ? 'bg-[#ff5708] text-white' : 'bg-white/5 text-slate-300'
            }`}
          >
            Custom Entry
          </button>
          <select
            value={mealType}
            onChange={(e) => setMealType(e.target.value as MealType)}
            className="ml-auto px-3 py-1.5 rounded-xl bg-[#0a0e17] border border-white/10 text-xs text-white"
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
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search chicken, paneer, dal, oats, salmon, idli..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0a0e17] border border-white/10 text-sm text-white"
              />
            </div>

            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectFood(item)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    selectedFood.id === item.id
                      ? 'bg-[#ff5708]/15 border-[#ff5708]/40 text-white'
                      : 'bg-[#0a0e17] border-white/5 text-slate-300 hover:border-white/20'
                  }`}
                >
                  <div className="flex justify-between text-sm font-medium">
                    <span>{item.name}</span>
                    <span className="font-mono-num text-[#ff884d]">{item.calories} kcal</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {item.servingSize} · {item.source}
                  </div>
                </button>
              ))}
            </div>

            {/* Portion Slider */}
            <div className="inset-surface rounded-xl p-4 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Portion Weight</span>
                <span className="font-mono-num font-bold text-white">{grams} g</span>
              </div>
              <input
                type="range"
                min={10}
                max={500}
                step={5}
                value={grams}
                onChange={(e) => setGrams(Number(e.target.value))}
                className="w-full accent-[#ff5708]"
              />
              <div className="grid grid-cols-5 gap-2 text-center text-xs font-mono-num pt-1">
                <div><div className="text-[#ff884d] font-bold">{scaled.calories}</div><div className="text-[10px] text-slate-500">kcal</div></div>
                <div><div className="text-[#4edea3] font-bold">{scaled.protein}g</div><div className="text-[10px] text-slate-500">P</div></div>
                <div><div className="text-white font-bold">{scaled.carbs}g</div><div className="text-[10px] text-slate-500">C</div></div>
                <div><div className="text-[#4cd7f6] font-bold">{scaled.fat}g</div><div className="text-[10px] text-slate-500">F</div></div>
                <div><div className="text-purple-400 font-bold">{scaled.fiber}g</div><div className="text-[10px] text-slate-500">Fiber</div></div>
              </div>
            </div>

            <button
              onClick={submitVerified}
              className="w-full py-2.5 rounded-xl bg-[#4edea3] text-[#090d16] text-sm font-bold"
            >
              Add to Food Journal
            </button>
          </div>
        ) : (
          <form onSubmit={submitCustom} className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Meal Name</label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Homemade Protein Smoothie"
                className="w-full px-3 py-2 rounded-xl bg-[#0a0e17] border border-white/10 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Calories</label>
                <input type="number" value={customCalories} onChange={(e) => setCustomCalories(Number(e.target.value))} className="w-full px-2.5 py-2 rounded-xl bg-[#0a0e17] border border-white/10 text-sm font-mono-num text-white" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Protein (g)</label>
                <input type="number" value={customProtein} onChange={(e) => setCustomProtein(Number(e.target.value))} className="w-full px-2.5 py-2 rounded-xl bg-[#0a0e17] border border-white/10 text-sm font-mono-num text-white" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Carbs (g)</label>
                <input type="number" value={customCarbs} onChange={(e) => setCustomCarbs(Number(e.target.value))} className="w-full px-2.5 py-2 rounded-xl bg-[#0a0e17] border border-white/10 text-sm font-mono-num text-white" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Fat (g)</label>
                <input type="number" value={customFat} onChange={(e) => setCustomFat(Number(e.target.value))} className="w-full px-2.5 py-2 rounded-xl bg-[#0a0e17] border border-white/10 text-sm font-mono-num text-white" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Fiber (g)</label>
                <input type="number" value={customFiber} onChange={(e) => setCustomFiber(Number(e.target.value))} className="w-full px-2.5 py-2 rounded-xl bg-[#0a0e17] border border-white/10 text-sm font-mono-num text-white" />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#ff5708] text-white text-sm font-bold">
              Log Custom Meal
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
