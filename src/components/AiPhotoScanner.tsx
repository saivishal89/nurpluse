import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Edit3,
  ImagePlus,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload
} from 'lucide-react';
import { AnalyzedFoodItem, FoodLogEntry, MealType } from '../types';
import { fetchApiJson, sanitizeErrorMessage } from '../utils/api';
import { prepareMealPhoto } from '../utils/image';
import { NumericInput } from './NumericInput';

interface AiPhotoScannerProps {
  onLogAnalyzedMeal: (entry: Omit<FoodLogEntry, 'id' | 'timestamp'>) => void;
}

interface EditableFoodItem extends AnalyzedFoodItem {
  id: string;
  quantity: number;
  unit: string;
  unitCalories: number;
  unitProtein: number;
  unitCarbs: number;
  unitFat: number;
  unitFiber: number;
  editing?: boolean;
}

interface ScanResult {
  analysisId: string;
  mealName: string;
  items: EditableFoodItem[];
  healthScore: number;
  tags: string[];
  nutritionInsights: string;
}

interface AnalyzeMealApiResponse {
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

function toEditableItem(raw: AnalyzedFoodItem, idx: number): EditableFoodItem {
  const qty = Math.max(0.1, Number(raw.quantity) || 1);
  const calories = Math.max(0, Math.round(Number(raw.calories) || 0));
  const protein = Math.max(0, Number(raw.protein) || 0);
  const carbs = Math.max(0, Number(raw.carbs) || 0);
  const fat = Math.max(0, Number(raw.fat) || 0);
  const fiber = Math.max(0, Number(raw.fiber) || 0);

  return {
    id: `item-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name: raw.name || 'Detected food',
    quantity: Number(qty.toFixed(2)),
    unit: raw.unit || 'serving',
    portion: raw.portion || `${qty} serving`,
    cookingMethod: raw.cookingMethod,
    calories,
    protein: Number(protein.toFixed(1)),
    carbs: Number(carbs.toFixed(1)),
    fat: Number(fat.toFixed(1)),
    fiber: Number(fiber.toFixed(1)),
    unitCalories: calories / qty,
    unitProtein: protein / qty,
    unitCarbs: carbs / qty,
    unitFat: fat / qty,
    unitFiber: fiber / qty,
    editing: false
  };
}

export function AiPhotoScanner({ onLogAnalyzedMeal }: AiPhotoScannerProps) {
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);
  const loggedAnalysisIdsRef = useRef<Set<string>>(new Set());

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [notes, setNotes] = useState('');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [preparingImage, setPreparingImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loggedSuccessMsg, setLoggedSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const totals = useMemo(() => {
    if (!result) {
      return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    }
    return {
      calories: Math.round(result.items.reduce((sum, i) => sum + Math.max(0, i.calories), 0)),
      protein: Number(result.items.reduce((sum, i) => sum + Math.max(0, i.protein), 0).toFixed(1)),
      carbs: Number(result.items.reduce((sum, i) => sum + Math.max(0, i.carbs), 0).toFixed(1)),
      fat: Number(result.items.reduce((sum, i) => sum + Math.max(0, i.fat), 0).toFixed(1)),
      fiber: Number(result.items.reduce((sum, i) => sum + Math.max(0, i.fiber), 0).toFixed(1))
    };
  }, [result]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Always reset input so selecting/retaking the same file again still triggers onChange
    e.target.value = '';
    if (!file) return;

    // Cancel any previous in-flight scan before loading a new photo
    requestSeqRef.current += 1;
    abortControllerRef.current?.abort();
    setLoading(false);
    setPreparingImage(true);
    setResult(null);
    setError(null);
    setLoggedSuccessMsg(null);

    try {
      const prepared = await prepareMealPhoto(file);
      setPreviewUrl(prepared.analysisDataUrl);
      setThumbnailUrl(prepared.thumbnailDataUrl);
      setMimeType(prepared.mimeType);
    } catch (err) {
      setPreviewUrl(null);
      setThumbnailUrl('');
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load this image. Please choose a valid JPEG, PNG, or WebP photo.'
      );
    } finally {
      setPreparingImage(false);
    }
  };

  const analyzePhoto = async () => {
    if (!previewUrl || loading || preparingImage) return;

    const seq = ++requestSeqRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);
    setLoggedSuccessMsg(null);

    try {
      const data = await fetchApiJson<AnalyzeMealApiResponse>(
        '/api/analyze-meal',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: previewUrl,
            mimeType,
            notes,
            mealType
          }),
          signal: controller.signal
        },
        35_000
      );

      if (seq !== requestSeqRef.current) return;

      const editableItems = Array.isArray(data.items)
        ? data.items.map((item, idx) => toEditableItem(item, idx))
        : [];

      if (editableItems.length === 0) {
        throw new Error('No food items could be identified. Add brief Meal Notes and tap Retry Analysis.');
      }

      setResult({
        analysisId: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mealName: data.mealName || 'Scanned Meal',
        items: editableItems,
        healthScore: Number(data.healthScore) || 70,
        tags: Array.isArray(data.tags) ? data.tags : [],
        nutritionInsights: data.nutritionInsights || ''
      });
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') {
        return;
      }
      setError(
        sanitizeErrorMessage(
          err instanceof Error ? err.message : '',
          'Unable to analyze meal photo right now. Please tap Retry Analysis.'
        )
      );
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const updateItemQuantity = (itemId: string, nextQtyRaw: number) => {
    const nextQty = Math.max(0.25, Math.min(50, Number(nextQtyRaw.toFixed(2))));
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            quantity: nextQty,
            portion: `${nextQty} ${item.unit}`,
            calories: Math.round(item.unitCalories * nextQty),
            protein: Number((item.unitProtein * nextQty).toFixed(1)),
            carbs: Number((item.unitCarbs * nextQty).toFixed(1)),
            fat: Number((item.unitFat * nextQty).toFixed(1)),
            fiber: Number((item.unitFiber * nextQty).toFixed(1))
          };
        })
      };
    });
  };

  const updateItemField = (
    itemId: string,
    field: 'name' | 'portion' | 'calories' | 'protein' | 'carbs' | 'fat' | 'fiber',
    value: string | number
  ) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId) return item;
          if (field === 'name' || field === 'portion') {
            return { ...item, [field]: String(value) };
          }
          const numVal = Math.max(0, Number(value) || 0);
          const qty = Math.max(0.1, item.quantity);
          const updated = { ...item, [field]: numVal };
          if (field === 'calories') updated.unitCalories = numVal / qty;
          if (field === 'protein') updated.unitProtein = numVal / qty;
          if (field === 'carbs') updated.unitCarbs = numVal / qty;
          if (field === 'fat') updated.unitFat = numVal / qty;
          if (field === 'fiber') updated.unitFiber = numVal / qty;
          if (field === 'protein' || field === 'carbs' || field === 'fat' || field === 'fiber') {
            const safeCarbs = Math.max(updated.carbs, updated.fiber);
            updated.carbs = safeCarbs;
            updated.unitCarbs = safeCarbs / qty;
            const recomputedCalories = Math.round(
              updated.protein * 4 + Math.max(0, safeCarbs - updated.fiber) * 4 + updated.fiber * 2 + updated.fat * 9
            );
            updated.calories = recomputedCalories;
            updated.unitCalories = recomputedCalories / qty;
          }
          return updated;
        })
      };
    });
  };

  const toggleItemEdit = (itemId: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId ? { ...item, editing: !item.editing } : item
        )
      };
    });
  };

  const removeItem = (itemId: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.filter((item) => item.id !== itemId)
      };
    });
  };

  const addCustomDetectedItem = () => {
    setResult((prev) => {
      if (!prev) return prev;
      const newItem = toEditableItem(
        {
          name: 'Extra Item',
          quantity: 1,
          unit: 'serving',
          portion: '1 serving',
          calories: 100,
          protein: 5,
          carbs: 10,
          fat: 4,
          fiber: 1
        },
        prev.items.length
      );
      newItem.editing = true;
      return { ...prev, items: [...prev.items, newItem] };
    });
  };

  const handleLogMeal = () => {
    if (!result || result.items.length === 0) return;
    if (loggedAnalysisIdsRef.current.has(result.analysisId)) return;

    loggedAnalysisIdsRef.current.add(result.analysisId);
    const mealName = result.mealName.trim() || 'Scanned Meal';

    onLogAnalyzedMeal({
      mealType,
      name: mealName,
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein),
      carbs: Math.round(totals.carbs),
      fat: Math.round(totals.fat),
      fiber: Math.round(totals.fiber),
      photoUrl: thumbnailUrl || undefined,
      items: result.items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        unit: i.unit,
        portion: i.portion,
        cookingMethod: i.cookingMethod,
        calories: Math.round(i.calories),
        protein: Number(i.protein.toFixed(1)),
        carbs: Number(i.carbs.toFixed(1)),
        fat: Number(i.fat.toFixed(1)),
        fiber: Number(i.fiber.toFixed(1))
      })),
      healthScore: result.healthScore,
      dietaryTags: result.tags,
      nutritionInsights: result.nutritionInsights,
      source: 'ai_scan'
    });

    setLoggedSuccessMsg(`Logged ${mealName} (${totals.calories} kcal)`);
    setResult(null);
    setPreviewUrl(null);
    setThumbnailUrl('');
    setNotes('');
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="glass-card rounded-[24px] sm:rounded-[28px] p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-600" />
              AI Meal Scanner
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Snap or upload a dish — edit portions &amp; items before logging
            </p>
          </div>
          {previewUrl && (
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              disabled={preparingImage || loading}
              className="neu-btn-soft rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600" />
              Change Photo
            </button>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
          {/* Upload / Preview */}
          <div className="space-y-4 min-w-0">
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Choose meal photo from gallery"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Capture meal photo with camera"
            />

            <div
              onClick={() => !preparingImage && galleryInputRef.current?.click()}
              className="inset-surface rounded-2xl border-2 border-dashed border-blue-300/70 hover:border-blue-500 transition-colors min-h-[195px] flex flex-col items-center justify-center p-3 cursor-pointer overflow-hidden"
            >
              {preparingImage ? (
                <div className="text-center space-y-2 py-6">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-600 mx-auto" />
                  <div className="text-xs font-semibold text-slate-700">Optimizing photo for AI vision...</div>
                </div>
              ) : previewUrl ? (
                <div className="w-full space-y-2">
                  <img src={previewUrl} alt="Meal preview" className="w-full max-h-56 rounded-xl object-cover" />
                  <div className="flex items-center justify-between px-1 text-xs">
                    <span className="text-slate-700 font-medium">Optimized photo ready</span>
                    <span className="font-mono-num text-blue-600 font-semibold">Vision Ready</span>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-2 py-4">
                  <div className="w-12 h-12 rounded-2xl neu-btn-primary flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-sm font-semibold text-slate-800">Tap to choose meal photo</div>
                  <div className="text-xs text-slate-500">Supports JPEG, PNG, WebP</div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={preparingImage || loading}
                className="neu-btn-soft rounded-2xl py-2 px-3 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Camera className="w-3.5 h-3.5 text-blue-600" />
                Use Camera
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={preparingImage || loading}
                className="neu-btn-soft rounded-2xl py-2 px-3 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <ImagePlus className="w-3.5 h-3.5 text-blue-600" />
                Pick Image
              </button>
            </div>

            {/* Meal Type Pill Chips */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 block">Meal Type</span>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((mt) => (
                  <button
                    key={mt}
                    type="button"
                    onClick={() => setMealType(mt)}
                    className={`py-2 px-1.5 rounded-full text-[11px] sm:text-xs font-semibold capitalize transition-all text-center ${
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
                placeholder="e.g. 3 boiled eggs, 2 rotis, 1 tsp ghee"
                className="w-full px-4 py-2.5 rounded-2xl neu-input text-sm placeholder:text-slate-400"
              />
            </div>

            <button
              type="button"
              onClick={analyzePhoto}
              disabled={!previewUrl || loading || preparingImage}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full neu-btn-primary text-sm font-semibold disabled:opacity-40 transition-transform duration-150 active:scale-[0.98]"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Analyzing Meal...' : 'Analyze Meal'}
            </button>
          </div>

          {/* Results / Error */}
          <div className="inset-surface rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between min-w-0">
            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700 space-y-3">
                <div>{error}</div>
                <button
                  type="button"
                  onClick={analyzePhoto}
                  disabled={!previewUrl || loading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-100 hover:bg-rose-200 disabled:opacity-50 text-xs font-semibold text-rose-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Analysis
                </button>
              </div>
            )}

            {!error && !result && (
              <div className="text-center my-auto text-sm text-slate-500 py-8 space-y-2">
                {loggedSuccessMsg && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold mb-2">
                    <Check className="w-3.5 h-3.5" />
                    {loggedSuccessMsg}
                  </div>
                )}
                <p>
                  Upload a meal photo and tap <strong className="text-slate-800">Analyze Meal</strong> to break down portions, calories, and macros.
                </p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <input
                      type="text"
                      value={result.mealName}
                      onChange={(e) =>
                        setResult((prev) => (prev ? { ...prev, mealName: e.target.value } : prev))
                      }
                      aria-label="Meal name"
                      className="w-full bg-transparent text-base font-bold text-slate-900 focus:outline-none border-b border-transparent focus:border-blue-400"
                    />
                    <div className="text-xs font-mono-num text-blue-600 font-semibold mt-0.5 capitalize">
                      {mealType} · {totals.calories} kcal · {totals.protein}g Protein
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-mono-num text-xs font-bold shrink-0">
                    Score {result.healthScore}/100
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center">
                  {[
                    { label: 'Protein', val: `${totals.protein}g`, color: 'text-blue-600' },
                    { label: 'Carbs', val: `${totals.carbs}g`, color: 'text-indigo-600' },
                    { label: 'Fat', val: `${totals.fat}g`, color: 'text-cyan-600' },
                    { label: 'Fiber', val: `${totals.fiber}g`, color: 'text-emerald-600' }
                  ].map((m) => (
                    <div key={m.label} className="rounded-2xl neu-btn-soft p-2 sm:p-2.5 min-w-0">
                      <div className={`font-mono-num font-bold text-xs sm:text-sm truncate ${m.color}`}>{m.val}</div>
                      <div className="text-[10px] text-slate-500">{m.label}</div>
                    </div>
                  ))}
                </div>

                {/* Editable Detected Food Items */}
                <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Detected Items ({result.items.length})
                    </span>
                    <button
                      type="button"
                      onClick={addCustomDetectedItem}
                      className="text-[11px] font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add Item
                    </button>
                  </div>

                  {result.items.map((item) => (
                    <div key={item.id} className="neu-btn-soft rounded-2xl p-3 space-y-2 min-w-0">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 break-words leading-snug">
                            {item.name} ({item.portion})
                          </p>
                          <p className="text-[11px] font-mono-num text-slate-500 mt-0.5">
                            {item.calories} kcal · P {item.protein}g · C {item.carbs}g · F {item.fat}g · Fib {item.fiber}g
                          </p>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateItemQuantity(item.id, Math.max(0.5, item.quantity - 1))}
                            className="w-7 h-7 rounded-full bg-white/85 text-slate-700 inline-flex items-center justify-center border border-slate-200"
                            aria-label={`Decrease quantity for ${item.name}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-mono-num text-xs font-bold text-blue-600 min-w-[26px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateItemQuantity(item.id, item.quantity + 1)}
                            className="w-7 h-7 rounded-full bg-white/85 text-slate-700 inline-flex items-center justify-center border border-slate-200"
                            aria-label={`Increase quantity for ${item.name}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleItemEdit(item.id)}
                            className="w-7 h-7 rounded-lg text-slate-500 hover:text-blue-600 inline-flex items-center justify-center"
                            aria-label={`Edit ${item.name}`}
                            title="Edit item & macros"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 inline-flex items-center justify-center"
                            aria-label={`Remove ${item.name}`}
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {item.editing && (
                        <div className="pt-2 border-t border-slate-200/70 space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => updateItemField(item.id, 'name', e.target.value)}
                              placeholder="Item name"
                              className="px-2.5 py-1.5 rounded-xl neu-input text-xs"
                            />
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-slate-500">Qty:</span>
                              <NumericInput
                                allowDecimal
                                min={0.25}
                                max={50}
                                value={item.quantity}
                                fallback={1}
                                onValueChange={(next) => updateItemQuantity(item.id, next)}
                                className="w-full px-2 py-1.5 rounded-xl neu-input text-xs font-mono-num text-center"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-5 gap-1.5">
                            {[
                              { key: 'calories' as const, label: 'Kcal', val: item.calories },
                              { key: 'protein' as const, label: 'P(g)', val: item.protein },
                              { key: 'carbs' as const, label: 'C(g)', val: item.carbs },
                              { key: 'fat' as const, label: 'F(g)', val: item.fat },
                              { key: 'fiber' as const, label: 'Fib', val: item.fiber }
                            ].map((f) => (
                              <div key={f.key}>
                                <span className="block text-[9px] text-slate-500 mb-0.5 text-center">{f.label}</span>
                                <NumericInput
                                  allowDecimal={f.key !== 'calories'}
                                  min={0}
                                  max={3000}
                                  value={f.val}
                                  fallback={0}
                                  onValueChange={(next) => updateItemField(item.id, f.key, next)}
                                  className="w-full px-1.5 py-1 rounded-lg neu-input text-[11px] font-mono-num text-center"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {result.nutritionInsights && (
                  <p className="text-xs text-slate-700 neu-btn-soft p-3.5 rounded-2xl leading-relaxed">
                    {result.nutritionInsights}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleLogMeal}
                  disabled={result.items.length === 0}
                  className="w-full py-3 rounded-full neu-btn-primary font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-40 transition-transform duration-150 active:scale-[0.98]"
                >
                  <Check className="w-4 h-4" />
                  Log to Today’s Journal ({totals.calories} kcal)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
