import { Award, Camera, Droplets, Dumbbell, Flame, Lock, Trophy } from 'lucide-react';
import { Milestone, StreakState } from '../types';

interface StreaksAndMilestonesProps {
  streaks: StreakState;
  milestones: Milestone[];
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function MilestoneIcon({ icon, unlocked }: { icon: string; unlocked: boolean }) {
  const cls = `w-5 h-5 ${unlocked ? 'text-white' : 'text-slate-400'}`;
  switch (icon) {
    case 'Flame':
      return <Flame className={cls} />;
    case 'Droplets':
      return <Droplets className={cls} />;
    case 'Camera':
      return <Camera className={cls} />;
    case 'Dumbbell':
      return <Dumbbell className={cls} />;
    default:
      return <Trophy className={cls} />;
  }
}

export function StreaksAndMilestones({ streaks, milestones }: StreaksAndMilestonesProps) {
  const xpForNext = streaks.level * 250;
  const xpProgress = Math.min(100, Math.round(((streaks.xp % 250) / 250) * 100));

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-5">
        <div className="glass-card rounded-[28px] p-6">
          <div className="text-xs font-medium text-slate-500">Current Streak</div>
          <div className="text-3xl font-bold font-mono-num text-blue-600 mt-1 flex items-center gap-2">
            <Flame className="w-6 h-6" />
            {streaks.currentStreak} days
          </div>
          <div className="text-xs text-slate-500 mt-1">Best: {streaks.longestStreak} days</div>
        </div>

        <div className="glass-card rounded-[28px] p-6">
          <div className="text-xs font-medium text-slate-500">Athlete Level</div>
          <div className="text-3xl font-bold font-mono-num text-slate-900 mt-1">
            Level {streaks.level}
          </div>
          <div className="mt-2.5 h-2.5 rounded-full inset-surface p-0.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
          <div className="text-[11px] font-mono-num text-slate-500 mt-1.5">
            {streaks.xp} XP · {250 - (streaks.xp % 250)} XP to next ({xpForNext})
          </div>
        </div>

        <div className="glass-card rounded-[28px] p-6">
          <div className="text-xs font-medium text-slate-500 mb-3">Weekly Consistency</div>
          <div className="flex items-center justify-between gap-1.5">
            {DAY_LABELS.map((day, idx) => {
              const active = streaks.weeklyActiveDays[idx];
              return (
                <div key={day} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold ${
                      active ? 'neu-btn-primary' : 'inset-surface text-slate-400'
                    }`}
                  >
                    {active ? '✓' : '·'}
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">{day}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-[28px] p-6">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-blue-600" />
          Milestone Badges
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl p-4 transition-all ${
                m.unlocked ? 'neu-btn-soft' : 'inset-surface opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    m.unlocked ? 'neu-btn-primary' : 'bg-slate-200/70'
                  }`}
                >
                  <MilestoneIcon icon={m.icon} unlocked={m.unlocked} />
                </div>
                <span className="text-xs font-mono-num font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600">
                  +{m.xpReward} XP
                </span>
              </div>
              <div className="mt-3 font-bold text-slate-900 flex items-center gap-1.5">
                <span>{m.title}</span>
                {!m.unlocked && <Lock className="w-3.5 h-3.5 text-slate-400" />}
              </div>
              <p className="text-xs text-slate-500 mt-1">{m.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
