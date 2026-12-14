import { useState } from 'react';
import { X } from 'lucide-react';
import {
  ActivityLevel,
  DietaryPreference,
  EquipmentType,
  ExperienceLevel,
  FitnessGoal,
  Gender,
  UserProfile
} from '../types';
import { recomputeProfileTargets } from '../utils/calculator';

interface ProfileModalProps {
  profile: UserProfile;
  onSave: (updated: UserProfile) => void;
  onClose: () => void;
}

export function ProfileModal({ profile, onSave, onClose }: ProfileModalProps) {
  const [draft, setDraft] = useState<UserProfile>(() => recomputeProfileTargets(profile));
  const [allergyInput, setAllergyInput] = useState(profile.allergiesList.join(', '));

  const updateField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    const resetsCalories =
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
        ...(resetsCalories ? { customCalories: null } : {})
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
        allergiesList
      })
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card rounded-[28px] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-slate-900">Biometrics & Nutrition Profile</h2>
          <button onClick={onClose} className="p-2 rounded-full neu-btn-soft text-slate-500 hover:text-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Mifflin-St Jeor Preview */}
        <div className="inset-surface rounded-2xl p-4 mb-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-[11px] text-slate-500">BMR</div>
            <div className="font-mono-num font-bold text-slate-800">{draft.bmr} kcal</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">TDEE</div>
            <div className="font-mono-num font-bold text-slate-800">{draft.tdee} kcal</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Daily Target</div>
            <div className="font-mono-num font-bold text-blue-600">{draft.targetCalories} kcal</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">BMI</div>
            <div className="font-mono-num font-bold text-emerald-600">
              {draft.bmi} ({draft.bmiCategory})
            </div>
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
              <input
                type="number"
                value={draft.age}
                onChange={(e) => updateField('age', Number(e.target.value))}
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
              <label className="text-xs font-medium text-slate-600 block mb-1">Height (cm)</label>
              <input
                type="number"
                value={draft.heightCm}
                onChange={(e) => updateField('heightCm', Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Current Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={draft.weightKg}
                onChange={(e) => updateField('weightKg', Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-2xl neu-input text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Target Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={draft.targetWeightKg}
                onChange={(e) => updateField('targetWeightKg', Number(e.target.value))}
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

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full neu-btn-soft text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full neu-btn-primary text-xs font-semibold"
            >
              Save & Recalculate Targets
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
