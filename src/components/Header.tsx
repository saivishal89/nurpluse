import {
  Bell,
  Bot,
  Camera,
  CalendarDays,
  Droplets,
  Dumbbell,
  Flame,
  LayoutDashboard,
  PieChart,
  Trophy,
  UserCircle2
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ActiveTab, StreakState, UserProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { GoogleAuthButton } from './GoogleAuthButton';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  profile: UserProfile;
  streaks: StreakState;
  waterConsumedMl: number;
  unreadNotifications: number;
  isPWAInstalled: boolean;
  authUser: User | null;
  onOpenProfile: () => void;
  onOpenNotifications: () => void;
  onOpenInstallModal: () => void;
  onOpenLogin: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Today', icon: LayoutDashboard },
  { id: 'coach', label: 'AI Coach', icon: Bot },
  { id: 'scanner', label: 'Scan AI', icon: Camera },
  { id: 'mealprep', label: 'Meals & Prep', icon: CalendarDays },
  { id: 'workout', label: 'Workouts', icon: Dumbbell },
  { id: 'water', label: 'Hydration', icon: Droplets },
  { id: 'streaks', label: 'Milestones', icon: Trophy },
  { id: 'reports', label: 'Insights', icon: PieChart }
];

export function Header({
  activeTab,
  onSelectTab,
  profile,
  streaks,
  waterConsumedMl,
  unreadNotifications,
  isPWAInstalled,
  authUser,
  onOpenProfile,
  onOpenNotifications,
  onOpenInstallModal,
  onOpenLogin,
  onSignOut
}: HeaderProps) {
  const waterPct = Math.min(100, Math.round((waterConsumedMl / Math.max(profile.waterTargetMl, 1)) * 100));

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-[#090d16]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff5708] to-[#ff8533] flex items-center justify-center shadow-lg shadow-[#ff5708]/25">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-base tracking-tight text-white leading-none">
                NutriPulse <span className="text-[#4edea3]">AI</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 hidden sm:block">
                {profile.targetCalories} kcal · {profile.dietaryPreference.replace('_', ' ')}
              </div>
            </div>
          </button>

          {/* Status Pills & Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSelectTab('streaks')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#ff5708]/10 border border-[#ff5708]/25 text-xs font-mono-num text-[#ff884d]"
              title="Current Streak"
            >
              <Flame className="w-3.5 h-3.5 text-[#ff5708]" />
              <span>{streaks.currentStreak}d</span>
            </button>

            <button
              onClick={() => onSelectTab('water')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#4cd7f6]/10 border border-[#4cd7f6]/25 text-xs font-mono-num text-[#4cd7f6]"
              title="Daily Hydration"
            >
              <Droplets className="w-3.5 h-3.5" />
              <span>{waterPct}%</span>
            </button>

            <PWAInstallButton
              isInstalled={isPWAInstalled}
              onOpenInstallModal={onOpenInstallModal}
            />

            <GoogleAuthButton
              user={authUser}
              onOpenLogin={onOpenLogin}
              onSignOut={onSignOut}
            />

            <button
              onClick={onOpenNotifications}
              className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#ff5708] text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>

            <button
              onClick={onOpenProfile}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors"
            >
              <UserCircle2 className="w-4 h-4 text-[#4edea3]" />
              <span className="hidden md:inline">{profile.name}</span>
            </button>
          </div>
        </div>

        {/* Desktop Navigation Strip */}
        <nav className="hidden md:flex items-center gap-1 pb-3 overflow-x-auto">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => onSelectTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#ff5708] text-white shadow-sm shadow-[#ff5708]/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </header>
  );
}
