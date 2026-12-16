import { useEffect, useState } from 'react';
import { CheckCircle2, Dumbbell, Loader2, RefreshCw, Sparkles, Timer } from 'lucide-react';
import { UserProfile, WeeklyWorkoutPlan } from '../types';
import { soundEngine } from '../utils/sound';
import { fetchApiJson, sanitizeErrorMessage } from '../utils/api';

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
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApiJson<WeeklyWorkoutPlan>(
        '/api/generate-workout-plan',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profile })
        },
        40_000
      );
      onUpdateWorkoutPlan(data);
      setSelectedDayIdx(0);
    } catch (err) {
      setError(
        sanitizeErrorMessage(
          err instanceof Error ? err.message : '',
          'Unable to generate workout split. Please tap Retry.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleSetNumber = (exerciseId: string, setNum: number) => {
    const next: WeeklyWorkoutPlan = {
      ...workoutPlan,
      days: workoutPlan.days.map((day, di) => {
        if (di !== selectedDayIdx) return day;
        const updatedExercises = day.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const nextSets = setNum === ex.completedSets ? setNum - 1 : setNum;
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

  const restMins = String(Math.floor(restSeconds / 60)).padStart(2, '0');
  const restSecs = String(restSeconds % 60).padStart(2, '0');

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header & AI Split Button */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2 truncate">
            <Dumbbell className="w-5 h-5 text-blue-600 shrink-0" />
            <span className="truncate">{workoutPlan.splitName}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 capitalize">
            {activeDay ? `${activeDay.focus} · ${activeDay.durationMinutes} min` : `${profile.equipment.replace('_', ' ')} · ${profile.experienceLevel}`}
          </p>
        </div>

        <button
          onClick={regenerateSplit}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full neu-btn-soft text-xs font-semibold text-slate-700 shrink-0 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" /> : <Sparkles className="w-3.5 h-3.5 text-blue-600" />}
          {loading ? 'Generating...' : 'AI Split'}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            onClick={regenerateSplit}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-100 text-rose-700 font-semibold shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      )}

      {/* 7-Day Workout Split Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {workoutPlan.days.map((d, idx) => {
          const shortFocus = d.isRestDay ? 'Rest' : d.focus.split(/[\s/&]+/)[0] || 'Lift';
          return (
            <button
              key={d.day}
              onClick={() => setSelectedDayIdx(idx)}
              className={`rounded-2xl px-3.5 py-2 flex flex-col items-center shrink-0 transition-all ${
                idx === selectedDayIdx ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-700'
              }`}
            >
              <span className="text-[11px] font-semibold">{d.day.slice(0, 3)}</span>
              <span
                className={`text-[10px] font-mono-num ${
                  idx === selectedDayIdx ? 'text-blue-100' : 'text-slate-500'
                }`}
              >
                {shortFocus}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sticky Rest Timer Pill Bar */}
      {restSeconds > 0 && (
        <div className="sticky top-16 z-20 pt-1">
          <div className="neu-btn-primary text-white rounded-full px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4" />
              <span className="text-xs font-semibold">Rest Timer Active</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono-num font-bold text-sm">
                {restMins}:{restSecs}
              </span>
              <button
                type="button"
                onClick={() => setRestSeconds(0)}
                className="bg-white/20 hover:bg-white/30 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exercise Cards with Individual Set Pill Toggles */}
      {activeDay && (
        <div>
          {activeDay.isRestDay || activeDay.exercises.length === 0 ? (
            <div className="glass-card rounded-[28px] p-6 text-center text-sm text-slate-600">
              Active Recovery &amp; Mobility Day — focus on hydration, light walking, and protein intake.
            </div>
          ) : (
            <div className="space-y-3.5">
              {activeDay.exercises.map((ex) => {
                const done = ex.completedSets >= ex.sets;
                return (
                  <article
                    key={ex.id}
                    className={`glass-card rounded-[28px] p-5 space-y-3 ${
                      done ? 'ring-2 ring-emerald-400/70' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-[15px] text-slate-900 flex items-center gap-1.5">
                          {done && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                          {ex.name}
                        </h3>
                        <p className="text-xs font-mono-num text-slate-500 mt-0.5">
                          {ex.sets} sets × {ex.reps} · Rest {ex.restSeconds}s
                        </p>
                      </div>
                      <span
                        className={`inset-surface rounded-full px-2.5 py-0.5 font-mono-num text-xs font-semibold shrink-0 ${
                          done ? 'text-emerald-600' : 'text-blue-600'
                        }`}
                      >
                        {ex.completedSets}/{ex.sets}
                      </span>
                    </div>

                    {ex.notes && <p className="text-xs text-slate-500">{ex.notes}</p>}

                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {Array.from({ length: ex.sets }).map((_, idx) => {
                        const setNum = idx + 1;
                        const completed = setNum <= ex.completedSets;
                        return (
                          <button
                            key={setNum}
                            type="button"
                            onClick={() => toggleSetNumber(ex.id, setNum)}
                            className={`rounded-full py-1.5 px-2 font-mono-num text-xs font-semibold transition-all ${
                              completed ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-700'
                            }`}
                          >
                            Set {setNum} {completed ? '✓' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
