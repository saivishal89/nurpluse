import { useRef, useState } from 'react';
import { Camera, Check, Loader2, RefreshCw, Sparkles, Upload } from 'lucide-react';
import { AnalyzedFoodItem, FoodLogEntry, MealType } from '../types';
import { apiUrl } from '../utils/api';

interface AiPhotoScannerProps {
  onLogAnalyzedMeal: (entry: Omit<FoodLogEntry, 'id' | 'timestamp'>) => void;
}

interface ScanResult {
  mealName: string;
  items: AnalyzedFoodItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  healthScore: number;
  tags: string[];
  nutritionInsights: string;
}

export function AiPhotoScanner({ onLogAnalyzedMeal }: AiPhotoScannerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [notes, setNotes] = useState('');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMimeType(file.type || 'image/jpeg');
    setResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const analyzePhoto = async () => {
    if (!previewUrl) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/analyze-meal'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: previewUrl,
          mimeType,
          notes
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Analysis failed (${res.status})`);
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze meal photo.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogMeal = () => {
    if (!result) return;
    onLogAnalyzedMeal({
      mealType,
      name: result.mealName,
      calories: Math.round(result.totalCalories),
      protein: Math.round(result.totalProtein),
      carbs: Math.round(result.totalCarbs),
      fat: Math.round(result.totalFat),
      fiber: Math.round(result.totalFiber),
      photoUrl: previewUrl || undefined,
      items: result.items,
      healthScore: result.healthScore,
      dietaryTags: result.tags,
      nutritionInsights: result.nutritionInsights,
      source: 'ai_scan'
    });
    setResult(null);
    setPreviewUrl(null);
    setNotes('');
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="glass-card rounded-[28px] p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-600" />
              AI Meal Scanner
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Snap or upload a dish for instant macros &amp; health score
            </p>
          </div>
          {previewUrl && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="neu-btn-soft rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600" />
              Retake
            </button>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {/* Upload / Preview */}
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              className="inset-surface rounded-2xl border-2 border-dashed border-blue-300/70 hover:border-blue-500 transition-colors min-h-[210px] flex flex-col items-center justify-center p-3 cursor-pointer overflow-hidden"
            >
              {previewUrl ? (
                <div className="w-full space-y-2">
                  <img src={previewUrl} alt="Meal preview" className="w-full max-h-56 rounded-xl object-cover" />
                  <div className="flex items-center justify-between px-1 text-xs">
                    <span className="text-slate-700 font-medium">Meal photo loaded</span>
                    <span className="font-mono-num text-blue-600 font-semibold">AI Ready</span>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-2 py-4">
                  <div className="w-12 h-12 rounded-2xl neu-btn-primary flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-sm font-semibold text-slate-800">Tap to snap or upload dish</div>
                  <div className="text-xs text-slate-500">Supports JPEG, PNG, WebP</div>
                </div>
              )}
            </div>

            {/* Meal Type Pill Chips */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 block">Meal Type</span>
              <div className="flex flex-wrap gap-2">
                {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((mt) => (
                  <button
                    key={mt}
                    type="button"
                    onClick={() => setMealType(mt)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-all ${
                      mealType === mt ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-600'
                    }`}
                  >
                    {mt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 block">Meal Notes (Optional)</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 150g paneer, 1 tsp ghee, light dressing"
                className="w-full px-4 py-2.5 rounded-2xl neu-input text-sm placeholder:text-slate-400"
              />
            </div>

            <button
              onClick={analyzePhoto}
              disabled={!previewUrl || loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full neu-btn-primary text-sm font-semibold disabled:opacity-40 transition-transform duration-150 active:scale-[0.98]"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Analyzing Meal...' : 'Analyze Meal'}
            </button>
          </div>

          {/* Results / Error */}
          <div className="inset-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700 space-y-3">
                <div>{error}</div>
                <button
                  onClick={analyzePhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-100 text-xs font-semibold text-rose-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Analysis
                </button>
              </div>
            )}

            {!error && !result && (
              <div className="text-center my-auto text-sm text-slate-500 py-10">
                Upload a meal photo and tap <strong className="text-slate-800">Analyze Meal</strong> to break down portions, calories, and macros.
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{result.mealName}</h3>
                    <div className="text-xs font-mono-num text-blue-600 font-semibold mt-0.5">
                      {Math.round(result.totalCalories)} kcal · {Math.round(result.totalProtein)}g Protein
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-mono-num text-xs font-bold shrink-0">
                    Score {result.healthScore}/100
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: 'Protein', val: `${Math.round(result.totalProtein)}g`, color: 'text-blue-600' },
                    { label: 'Carbs', val: `${Math.round(result.totalCarbs)}g`, color: 'text-indigo-600' },
                    { label: 'Fat', val: `${Math.round(result.totalFat)}g`, color: 'text-cyan-600' },
                    { label: 'Fiber', val: `${Math.round(result.totalFiber)}g`, color: 'text-emerald-600' }
                  ].map((m) => (
                    <div key={m.label} className="rounded-2xl neu-btn-soft p-2.5">
                      <div className={`font-mono-num font-bold text-sm ${m.color}`}>{m.val}</div>
                      <div className="text-[10px] text-slate-500">{m.label}</div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {result.items.map((item, idx) => (
                    <div key={idx} className="neu-btn-soft rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {item.name} ({item.portion})
                        </p>
                        <p className="text-[11px] font-mono-num text-slate-500">
                          P {item.protein}g · C {item.carbs}g · F {item.fat}g
                        </p>
                      </div>
                      <span className="font-mono-num text-xs font-semibold text-slate-800 shrink-0">
                        {item.calories} kcal
                      </span>
                    </div>
                  ))}
                </div>

                {result.nutritionInsights && (
                  <p className="text-xs text-slate-700 neu-btn-soft p-3.5 rounded-2xl leading-relaxed">
                    {result.nutritionInsights}
                  </p>
                )}

                <button
                  onClick={handleLogMeal}
                  className="w-full py-3 rounded-full neu-btn-primary font-semibold text-sm inline-flex items-center justify-center gap-2 transition-transform duration-150 active:scale-[0.98]"
                >
                  <Check className="w-4 h-4" />
                  Log to Today’s Journal
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
