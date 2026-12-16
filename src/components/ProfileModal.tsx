import { useState } from 'react';
import { LogIn, LogOut, UserCircle2, X } from 'lucide-react';
import type { AuthUser } from '../utils/auth';
import { NumericInput } from './NumericInput';
import {
  ActivityLevel,
  DietaryPreference,
  EquipmentType,
  ExperienceLevel,
  FitnessGoal,
  Gender,
  UserProfile
} from '../types';
import {
  cmToFeetInches,
  feetInchesToCm,
  recomputeProfileTargets
} from '../utils/calculator';

interface ProfileModalProps {
  profile: UserProfile;
  authUser?: AuthUser | null;
  onSave: (updated: UserProfile) => void;
  onOpenLogin?: () => void;
  onSignOut?: () => Promise<void>;
  onClose: () => void;
}

export function ProfileModal({
  profile,
  authUser,
  onSave,
  onOpenLogin,
  onSignOut,
  onClose
}: ProfileModalProps) {
  const [draft, setDraft] = useState<UserProfile>(() => recomputeProfileTargets(profile));
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [allergyInput, setAllergyInput] = useState(profile.allergiesList.join(', '));
  const { feet, inches } = cmToFeetInches(draft.heightCm);

  const updateField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    const resetsTargets =
      key === 'age' ||
      key === 'gender' ||
      key === 'heightCm' ||
      key === 'weightKg' ||
      key === 'goal' ||
      key === 'activityLevel';
    setDraft((prev) =>
      recomputeProfileTargets({
        ...prev,
        [key]: value,
        ...(resetsTargets ? { customCalories: null, dailyBurnTarget: undefined } : {})
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const allergiesList = allergyInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onSave(
      recomputeProfileTargets({
        ...draft,
        allergies: allergiesList.join(', '),
        allergiesList,
        profileConfigured: true
      })
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      <div className="glass-card rounded-t-[28px] sm:rounded-[28px] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5">
        {/* Mobile Drag Handle */}
        <div className="w-12 h-1.5 rounded-full bg-slate-300 mx-auto sm:hidden" />

        {/* Profile Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {authUser?.photoURL ? (
              <img
                src={authUser.photoURL}
                alt={profile.name}
                className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full neu-btn-primary text-white flex items-center justify-center shrink-0">
                <UserCircle2 className="w-6 h-6" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {draft.name || 'Biometrics Profile'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {authUser?.email || 'Local Guest Session'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {authUser ? (
              onSignOut && (
                <button
                  type="button"
                  onClick={async () => {
                    await onSignOut();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-semibold text-slate-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              )
            ) : (
              onOpenLogin && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLogin();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-semibold text-blue-600"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
              )
            )}
            <button onClick={onClose} className="p-2 rounded-full neu-btn-soft text-slate-500 hover:text-slate-800">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Mifflin-St Jeor Preview */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="inset-surface rounded-2xl p-3">
            <div className="text-[11px] font-semibold text-slate-500">BMR</div>
            <div className="font-mono-num font-bold text-slate-900 text-sm sm:text-base mt-0.5">{draft.bmr}</div>
            <div className="text-[10px] font-mono-num text-slate-500">kcal</div>
          </div>
          <div className="inset-surface rounded-2xl p-3">
            <div className="text-[11px] font-semibold text-slate-500">TDEE</div>
            <div className="font-mono-num font-bold text-slate-900 text-sm sm:text-base mt-0.5">{draft.tdee}</div>
            <div className="text-[10px] font-mono-num text-slate-500">kcal</div>
          </div>
          <div className="inset-surface rounded-2xl p-3">
            <div className="text-[11px] font-semibold text-blue-600">Target · BMI {draft.bmi}</div>
            <div className="font-mono-num font-bold text-blue-600 text-sm sm:text-base mt-0.5">{draft.targetCalories}</div>
            <div className="text-[10px] font-mono-num text-emerald-600 font-semibold">
              {draft.bmiCategory} · {(draft.heightCm / 100).toFixed(2)}m
            </div>
          </div>
        </div>

        {/* Live Macro Preview */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="inset-surface rounded-xl py-2 px-1">
            <div className="font-mono-num text-xs font-bold text-blue-600">{draft.proteinGrams}g</div>
            <div className="text-[10px] text-slate-500">Protein</div>
          </div>
          <div className="inset-surface rounded-xl py-2 px-1">
            <div className="font-mono-num text-xs font-bold text-indigo-600">{draft.carbsGrams}g</div>
            <div className="text-[10px] text-slate-500">Carbs</div>
          </div>
          <div className="inset-surface rounded-xl py-2 px-1">
            <div className="font-mono-num text-xs font-bold text-cyan-600">{draft.fatGrams}g</div>
            <div className="text-[10px] text-slate-500">Fat</div>
          </div>
          <div className="inset-surface rounded-xl py-2 px-1">
            <div className="font-mono-num text-xs font-bold text-emerald-600">{draft.fiberGrams}g</div>
            <div className="text-[10px] text-slate-500">Fiber</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => updateField('name', e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Age</label>
              <NumericInput
                min={13}
                max={100}
                value={draft.age}
                fallback={28}
                onValueChange={(next) => updateField('age', next)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Gender</label>
              <select
                value={draft.gender}
                onChange={(e) => updateField('gender', e.target.value as Gender)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-600">
                  Height ({heightUnit === 'cm' ? 'cm' : 'ft / in'})
                </label>
                <div className="inline-flex rounded-full bg-white/70 p-0.5 text-[10px] font-semibold border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setHeightUnit('cm')}
                    className={`px-2 py-0.5 rounded-full ${
                      heightUnit === 'cm' ? 'bg-blue-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    cm
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeightUnit('ft')}
                    className={`px-2 py-0.5 rounded-full ${
                      heightUnit === 'ft' ? 'bg-blue-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    ft/in
                  </button>
                </div>
              </div>
              {heightUnit === 'cm' ? (
                <NumericInput
                  allowDecimal
                  min={100}
                  max={250}
                  value={draft.heightCm}
                  fallback={172}
                  onValueChange={(next) => updateField('heightCm', next)}
                  className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm font-mono-num"
                />
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <NumericInput
                    min={3}
                    max={8}
                    value={feet}
                    fallback={5}
                    onValueChange={(nextFt) => updateField('heightCm', feetInchesToCm(nextFt, inches))}
                    className="w-full px-2.5 py-2 rounded-2xl neu-input text-sm font-mono-num text-center"
                    aria-label="Height feet"
                  />
                  <NumericInput
                    allowDecimal
                    min={0}
                    max={11.9}
                    value={inches}
                    fallback={0}
                    onValueChange={(nextIn) => updateField('heightCm', feetInchesToCm(feet, nextIn))}
                    className="w-full px-2.5 py-2 rounded-2xl neu-input text-sm font-mono-num text-center"
                    aria-label="Height inches"
                  />
                </div>
              )}
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Current Weight (kg)</label>
              <NumericInput
                allowDecimal
                min={30}
                max={300}
                value={draft.weightKg}
                fallback={72}
                onValueChange={(next) => updateField('weightKg', next)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Target Weight (kg)</label>
              <NumericInput
                allowDecimal
                min={30}
                max={300}
                value={draft.targetWeightKg}
                fallback={68}
                onValueChange={(next) => updateField('targetWeightKg', next)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm font-mono-num"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Fitness Goal</label>
              <select
                value={draft.goal}
                onChange={(e) => updateField('goal', e.target.value as FitnessGoal)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm"
              >
                <option value="shred">Fat Loss / Shred</option>
                <option value="recomp">Body Recomposition</option>
                <option value="build_muscle">Build Muscle</option>
                <option value="endurance">Endurance</option>
                <option value="maintenance">Maintenance</option>
                <option value="general_wellness">General Wellness</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Activity Level</label>
              <select
                value={draft.activityLevel}
                onChange={(e) => updateField('activityLevel', e.target.value as ActivityLevel)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm"
              >
                <option value="sedentary">Sedentary (1.2x)</option>
                <option value="light">Lightly Active (1.375x)</option>
                <option value="moderate">Moderately Active (1.55x)</option>
                <option value="active">Very Active (1.725x)</option>
                <option value="very_active">Athlete (1.9x)</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Dietary Mode</label>
              <select
                value={draft.dietaryPreference}
                onChange={(e) => updateField('dietaryPreference', e.target.value as DietaryPreference)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm"
              >
                <option value="balanced">Balanced</option>
                <option value="high_protein">High Protein</option>
                <option value="low_carb">Low Carb</option>
                <option value="keto">Keto</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="vegan">Vegan</option>
                <option value="mediterranean">Mediterranean</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Equipment</label>
              <select
                value={draft.equipment}
                onChange={(e) => updateField('equipment', e.target.value as EquipmentType)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm"
              >
                <option value="full_gym">Full Gym</option>
                <option value="home_dumbbells">Home Dumbbells</option>
                <option value="bodyweight">Bodyweight</option>
                <option value="resistance_bands">Resistance Bands</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Experience</label>
              <select
                value={draft.experienceLevel}
                onChange={(e) => updateField('experienceLevel', e.target.value as ExperienceLevel)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Cuisine Preference</label>
              <input
                type="text"
                value={draft.cuisinePreference}
                onChange={(e) => updateField('cuisinePreference', e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-rose-600 block mb-1">
                Strict Allergens (comma-separated)
              </label>
              <input
                type="text"
                value={allergyInput}
                onChange={(e) => setAllergyInput(e.target.value)}
                placeholder="e.g. peanuts, shellfish, dairy"
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-slate-200/80">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-full neu-btn-soft text-xs font-semibold inline-flex items-center justify-center shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 flex-1 sm:flex-none sm:ml-auto px-5 rounded-full neu-btn-primary text-xs font-semibold inline-flex items-center justify-center"
            >
              Save Biometrics &amp; Recalculate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
