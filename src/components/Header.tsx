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
import type { AuthUser } from '../utils/auth';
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
  authUser: AuthUser | null;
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
    <header className="no-print sticky top-0 z-40 border-b border-white/70 bg-[#ebf0f7]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-10 h-10 rounded-2xl neu-btn-primary flex items-center justify-center">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-base tracking-tight text-slate-900 leading-none">
                NutriPulse <span className="text-blue-600">AI</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 hidden sm:block">
                {profile.targetCalories} kcal · {profile.dietaryPreference.replace('_', ' ')}
              </div>
            </div>
          </button>

          {/* Status Pills & Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSelectTab('streaks')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-mono-num text-blue-600 font-semibold"
              title="Current Streak"
            >
              <Flame className="w-3.5 h-3.5 text-blue-600" />
              <span>{streaks.currentStreak}d</span>
            </button>

            <button
              onClick={() => onSelectTab('water')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-mono-num text-cyan-600 font-semibold"
              title="Daily Hydration"
            >
              <Droplets className="w-3.5 h-3.5 text-cyan-500" />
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
              className="relative p-2.5 rounded-2xl neu-btn-soft text-slate-600 transition-all"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full neu-btn-primary text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>

            <button
              onClick={onOpenProfile}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-semibold text-slate-700 transition-all"
            >
              <UserCircle2 className="w-4 h-4 text-blue-600" />
              <span className="hidden md:inline">{profile.name}</span>
            </button>
          </div>
        </div>

        {/* Desktop Navigation Tiles */}
        <nav className="hidden md:flex items-center gap-1.5 pb-3 overflow-x-auto">
          <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl inset-surface">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => onSelectTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'neu-btn-primary'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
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
