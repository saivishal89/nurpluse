import { useEffect, useState } from 'react';
import { CheckCircle2, Dumbbell, Loader2, RefreshCw, Sparkles, Timer } from 'lucide-react';
import { UserProfile, WeeklyWorkoutPlan } from '../types';
import { soundEngine } from '../utils/sound';
import { apiUrl } from '../utils/api';

interface WorkoutPlannerProps {
  profile: UserProfile;
  workoutPlan: WeeklyWorkoutPlan;
  onUpdateWorkoutPlan: (plan: WeeklyWorkoutPlan) => void;
  onWorkoutCompleted?: () => void;
}

export function WorkoutPlanner({
  profile,
  workoutPlan,
  onUpdateWorkoutPlan,
  onWorkoutCompleted
}: WorkoutPlannerProps) {
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restSeconds, setRestSeconds] = useState(0);

  useEffect(() => {
    if (restSeconds <= 0) return;
    const id = window.setInterval(() => {
      setRestSeconds((s) => {
        if (s <= 1) {
          soundEngine.playTimerDone();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restSeconds]);

  const activeDay = workoutPlan.days[selectedDayIdx] || workoutPlan.days[0];

  const regenerateSplit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/generate-workout-plan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      onUpdateWorkoutPlan(data);
      setSelectedDayIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate workout split.');
    } finally {
      setLoading(false);
    }
  };

  const incrementSet = (exerciseId: string) => {
    const next: WeeklyWorkoutPlan = {
      ...workoutPlan,
      days: workoutPlan.days.map((day, di) => {
        if (di !== selectedDayIdx) return day;
        const updatedExercises = day.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const nextSets = ex.completedSets >= ex.sets ? 0 : ex.completedSets + 1;
          if (nextSets > ex.completedSets && ex.restSeconds > 0) {
            setRestSeconds(ex.restSeconds);
          }
          return { ...ex, completedSets: nextSets };
        });
        const allDone =
          updatedExercises.length > 0 && updatedExercises.every((e) => e.completedSets >= e.sets);
        if (allDone) {
          soundEngine.playSuccess();
          onWorkoutCompleted?.();
        }
        return { ...day, exercises: updatedExercises };
      })
    };
    onUpdateWorkoutPlan(next);
  };

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-[28px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-blue-600" />
              {workoutPlan.splitName}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Equipment: {profile.equipment.replace('_', ' ')} · Level: {profile.experienceLevel}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {restSeconds > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-mono-num font-bold text-blue-600">
                <Timer className="w-3.5 h-3.5" />
                Rest: {restSeconds}s
              </div>
            )}
            <button
              onClick={regenerateSplit}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full neu-btn-primary text-xs font-semibold disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Generating Split...' : 'Generate AI Split'}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              onClick={regenerateSplit}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-100 text-rose-700 font-semibold"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        )}

        {/* Day Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
          {workoutPlan.days.map((d, idx) => (
            <button
              key={d.day}
              onClick={() => setSelectedDayIdx(idx)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                idx === selectedDayIdx ? 'neu-btn-primary' : 'neu-btn-soft text-slate-600'
              }`}
            >
              {d.day}
            </button>
          ))}
        </div>

        {activeDay && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">{activeDay.focus}</h3>
                <p className="text-xs text-slate-500 font-mono-num">
                  {activeDay.durationMinutes} min · ~{activeDay.estimatedCaloriesBurned} kcal burn
                </p>
              </div>
            </div>

            {activeDay.isRestDay || activeDay.exercises.length === 0 ? (
              <div className="inset-surface rounded-2xl p-6 text-center text-sm text-slate-600">
                Active Recovery & Mobility Day — focus on hydration, light walking, and protein intake.
              </div>
            ) : (
              <div className="space-y-3">
                {activeDay.exercises.map((ex) => {
                  const done = ex.completedSets >= ex.sets;
                  return (
                    <div
                      key={ex.id}
                      className={`inset-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 ${
                        done ? 'ring-2 ring-emerald-400/60' : ''
                      }`}
                    >
                      <div>
                        <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                          {done && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                          {ex.name}
                        </div>
                        <div className="text-xs font-mono-num text-slate-500 mt-1">
                          {ex.sets} sets × {ex.reps} · Rest {ex.restSeconds}s
                        </div>
                      </div>

                      <button
                        onClick={() => incrementSet(ex.id)}
                        className={`px-4 py-2 rounded-full text-xs font-mono-num font-semibold transition-all ${
                          done ? 'neu-btn-primary' : 'neu-btn-soft text-slate-700'
                        }`}
                      >
                        {ex.completedSets} / {ex.sets} Sets
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
