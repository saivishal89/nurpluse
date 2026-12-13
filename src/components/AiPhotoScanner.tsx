import { useRef, useState } from 'react';
import { Camera, Check, Loader2, RefreshCw, Sparkles, Upload } from 'lucide-react';
import { AnalyzedFoodItem, FoodLogEntry, MealType } from '../types';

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
      const res = await fetch('/api/analyze-meal', {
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
    <div className="glass-card rounded-2xl p-6 space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Camera className="w-5 h-5 text-[#ff5708]" />
          AI Food Photo Scanner
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Snap or upload a meal photo to estimate ingredients, portions, macros, and health score.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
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
            className="inset-surface rounded-2xl border-2 border-dashed border-white/15 hover:border-[#ff5708]/50 transition-colors min-h-[240px] flex flex-col items-center justify-center p-4 cursor-pointer overflow-hidden"
          >
            {previewUrl ? (
              <img src={previewUrl} alt="Meal preview" className="max-h-64 rounded-xl object-contain" />
            ) : (
              <div className="text-center space-y-2">
                <Upload className="w-8 h-8 text-[#ff5708] mx-auto" />
                <div className="text-sm font-medium text-white">Tap to take photo or upload image</div>
                <div className="text-xs text-slate-500">Supports JPEG, PNG, WebP</div>
              </div>
            )}
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional context (e.g. cooked in 1 tsp ghee, 150g paneer)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0e17] border border-white/10 text-sm text-white placeholder:text-slate-500"
          />

          <div className="flex items-center gap-2">
            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value as MealType)}
              className="px-3 py-2.5 rounded-xl bg-[#0a0e17] border border-white/10 text-sm text-white"
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="snack">Snack</option>
              <option value="dinner">Dinner</option>
            </select>

            <button
              onClick={analyzePhoto}
              disabled={!previewUrl || loading}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#ff5708] text-white text-sm font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Analyzing Meal...' : 'Analyze with Gemini'}
            </button>
          </div>
        </div>

        {/* Results / Error */}
        <div className="inset-surface rounded-2xl p-5 flex flex-col justify-between">
          {error && (
            <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-sm text-rose-200 space-y-3">
              <div>{error}</div>
              <button
                onClick={analyzePhoto}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/25 text-xs font-semibold text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Analysis
              </button>
            </div>
          )}

          {!error && !result && (
            <div className="text-center my-auto text-sm text-slate-500 py-12">
              Upload a meal photo and click <strong className="text-slate-300">Analyze with Gemini</strong> to view estimated calories & macros.
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-white">{result.mealName}</h3>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Health Score: <span className="font-mono-num text-[#4edea3] font-bold">{result.healthScore}/100</span>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#ff5708]/15 text-[#ff884d] font-mono-num text-sm font-bold">
                  {Math.round(result.totalCalories)} kcal
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Protein', val: `${Math.round(result.totalProtein)}g`, color: 'text-[#4edea3]' },
                  { label: 'Carbs', val: `${Math.round(result.totalCarbs)}g`, color: 'text-[#ff884d]' },
                  { label: 'Fat', val: `${Math.round(result.totalFat)}g`, color: 'text-[#4cd7f6]' },
                  { label: 'Fiber', val: `${Math.round(result.totalFiber)}g`, color: 'text-purple-400' }
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-[#121620] p-2.5 border border-white/5">
                    <div className={`font-mono-num font-bold text-sm ${m.color}`}>{m.val}</div>
                    <div className="text-[10px] text-slate-400">{m.label}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {result.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-xs text-slate-300 py-1 border-b border-white/5">
                    <span>{item.name} ({item.portion})</span>
                    <span className="font-mono-num text-slate-400">{item.calories} kcal</span>
                  </div>
                ))}
              </div>

              {result.nutritionInsights && (
                <p className="text-xs text-slate-300 bg-[#121620] p-3 rounded-xl border border-white/5">
                  {result.nutritionInsights}
                </p>
              )}

              <button
                onClick={handleLogMeal}
                className="w-full py-2.5 rounded-xl bg-[#4edea3] text-[#090d16] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                <Check className="w-4 h-4" />
                Add to Today’s Food Journal
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
