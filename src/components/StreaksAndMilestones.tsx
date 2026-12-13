import { Award, Camera, Droplets, Dumbbell, Flame, Lock, Trophy } from 'lucide-react';
import { Milestone, StreakState } from '../types';

interface StreaksAndMilestonesProps {
  streaks: StreakState;
  milestones: Milestone[];
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function MilestoneIcon({ icon, unlocked }: { icon: string; unlocked: boolean }) {
  const cls = `w-5 h-5 ${unlocked ? 'text-[#ff5708]' : 'text-slate-500'}`;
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
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="text-xs text-slate-400">Current Streak</div>
          <div className="text-3xl font-bold font-mono-num text-[#ff5708] mt-1 flex items-center gap-2">
            <Flame className="w-6 h-6" />
            {streaks.currentStreak} days
          </div>
          <div className="text-xs text-slate-400 mt-1">Best: {streaks.longestStreak} days</div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="text-xs text-slate-400">Athlete Level</div>
          <div className="text-3xl font-bold font-mono-num text-[#4edea3] mt-1">
            Level {streaks.level}
          </div>
          <div className="mt-2 h-2 rounded-full bg-[#0a0e17] overflow-hidden">
            <div className="h-full bg-[#4edea3]" style={{ width: `${xpProgress}%` }} />
          </div>
          <div className="text-[11px] font-mono-num text-slate-400 mt-1">
            {streaks.xp} XP · {250 - (streaks.xp % 250)} XP to next ({xpForNext})
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="text-xs text-slate-400 mb-3">Weekly Consistency</div>
          <div className="flex items-center justify-between gap-1.5">
            {DAY_LABELS.map((day, idx) => {
              const active = streaks.weeklyActiveDays[idx];
              return (
                <div key={day} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                      active
                        ? 'bg-[#ff5708] text-white'
                        : 'bg-[#0a0e17] text-slate-600 border border-white/10'
                    }`}
                  >
                    {active ? '✓' : '·'}
                  </div>
                  <span className="text-[10px] text-slate-400">{day}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-[#ff5708]" />
          Milestone Badges
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl p-4 border transition-all ${
                m.unlocked
                  ? 'bg-[#ff5708]/10 border-[#ff5708]/35'
                  : 'bg-[#0a0e17] border-white/10 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <MilestoneIcon icon={m.icon} unlocked={m.unlocked} />
                </div>
                <span className="text-xs font-mono-num px-2 py-0.5 rounded-full bg-white/5 text-slate-300">
                  +{m.xpReward} XP
                </span>
              </div>
              <div className="mt-3 font-semibold text-white flex items-center gap-1.5">
                <span>{m.title}</span>
                {!m.unlocked && <Lock className="w-3.5 h-3.5 text-slate-500" />}
              </div>
              <p className="text-xs text-slate-400 mt-1">{m.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
