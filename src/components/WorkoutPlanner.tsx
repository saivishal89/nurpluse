import { useEffect, useState } from 'react';
import { CheckCircle2, Dumbbell, Loader2, RefreshCw, Sparkles, Timer } from 'lucide-react';
import { UserProfile, WeeklyWorkoutPlan } from '../types';
import { soundEngine } from '../utils/sound';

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
      const res = await fetch('/api/generate-workout-plan', {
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
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-[#ff5708]" />
              {workoutPlan.splitName}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Equipment: {profile.equipment.replace('_', ' ')} · Level: {profile.experienceLevel}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {restSeconds > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#4cd7f6]/15 border border-[#4cd7f6]/35 text-xs font-mono-num text-[#4cd7f6]">
                <Timer className="w-3.5 h-3.5" />
                Rest: {restSeconds}s
              </div>
            )}
            <button
              onClick={regenerateSplit}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#ff5708] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Generating Split...' : 'Generate AI Split'}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              onClick={regenerateSplit}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/25 text-white"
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
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                idx === selectedDayIdx
                  ? 'bg-[#ff5708] text-white'
                  : 'bg-[#0a0e17] text-slate-400 hover:text-white border border-white/10'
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
                <h3 className="text-base font-bold text-white">{activeDay.focus}</h3>
                <p className="text-xs text-slate-400 font-mono-num">
                  {activeDay.durationMinutes} min · ~{activeDay.estimatedCaloriesBurned} kcal burn
                </p>
              </div>
            </div>

            {activeDay.isRestDay || activeDay.exercises.length === 0 ? (
              <div className="inset-surface rounded-xl p-6 text-center text-sm text-slate-300">
                Active Recovery & Mobility Day — focus on hydration, light walking, and protein intake.
              </div>
            ) : (
              <div className="space-y-3">
                {activeDay.exercises.map((ex) => {
                  const done = ex.completedSets >= ex.sets;
                  return (
                    <div
                      key={ex.id}
                      className={`inset-surface rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border ${
                        done ? 'border-[#4edea3]/40' : 'border-white/5'
                      }`}
                    >
                      <div>
                        <div className="font-semibold text-sm text-white flex items-center gap-2">
                          {done && <CheckCircle2 className="w-4 h-4 text-[#4edea3]" />}
                          {ex.name}
                        </div>
                        <div className="text-xs font-mono-num text-slate-400 mt-1">
                          {ex.sets} sets × {ex.reps} · Rest {ex.restSeconds}s
                        </div>
                      </div>

                      <button
                        onClick={() => incrementSet(ex.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-mono-num font-semibold transition-colors ${
                          done
                            ? 'bg-[#4edea3]/20 text-[#4edea3] border border-[#4edea3]/40'
                            : 'bg-white/10 hover:bg-white/15 text-white'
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
