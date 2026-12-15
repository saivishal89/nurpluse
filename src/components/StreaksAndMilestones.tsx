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
    <div className="space-y-4 sm:space-y-6">
      <div className="glass-card rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-blue-600">Active Streak</span>
            <h1 className="text-2xl sm:text-3xl font-bold font-mono-num text-slate-900 mt-0.5">
              {streaks.currentStreak} Days
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Personal best: <span className="font-mono-num font-semibold">{streaks.longestStreak}</span> days
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl neu-btn-primary text-white flex items-center justify-center">
            <Flame className="w-7 h-7" />
          </div>
        </div>

        {/* Athlete XP Progress */}
        <div className="inset-surface rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">Athlete XP · Level {streaks.level}</span>
            <span className="font-mono-num font-semibold text-blue-600">
              {streaks.xp} / {xpForNext} XP
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#edf2f8] overflow-hidden">
            <div
              className="h-full rounded-full bar-protein transition-all duration-300"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
        </div>

        {/* 7-Day Weekly Dot Tracker */}
        <div className="grid grid-cols-7 gap-1.5 pt-1">
          {DAY_LABELS.map((day, idx) => {
            const active = streaks.weeklyActiveDays[idx];
            return (
              <div key={day} className="flex flex-col items-center gap-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono-num font-bold ${
                    active ? 'neu-btn-primary text-white' : 'inset-surface text-slate-400'
                  }`}
                >
                  {active ? '✓' : '–'}
                </div>
                <span className="text-[11px] text-slate-500 font-semibold">{day[0]}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="glass-card rounded-[28px] p-5 sm:p-6">
        <h2 className="text-[15px] sm:text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-blue-600" />
          Achievement Badges
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl p-3.5 sm:p-4 transition-all flex flex-col gap-2 ${
                m.unlocked ? 'neu-btn-soft' : 'inset-surface opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${
                    m.unlocked ? 'neu-btn-primary' : 'bg-[#edf2f8]'
                  }`}
                >
                  <MilestoneIcon icon={m.icon} unlocked={m.unlocked} />
                </div>
                <span className="text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
                  +{m.xpReward}
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-900 flex items-center gap-1">
                <span>{m.title}</span>
                {!m.unlocked && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">{m.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
