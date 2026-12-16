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
    <header className="no-print sticky top-0 z-40 border-b border-white/80 bg-[#ebf0f7]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Brand */}
          <button
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2 sm:gap-2.5 text-left group min-w-0 shrink"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl neu-btn-primary flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-[13px] sm:text-base tracking-tight text-slate-900 leading-tight whitespace-nowrap">
                NutriPulse <span className="text-blue-600">AI</span>
              </div>
              <div className="hidden sm:block text-[11px] font-mono-num text-slate-500 mt-0.5 truncate">
                {profile.targetCalories.toLocaleString()} kcal · {profile.dietaryPreference.replace('_', ' ')}
              </div>
            </div>
          </button>

          {/* Status Pills & Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => onSelectTab('streaks')}
              className={`h-8 inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 rounded-full text-[11px] font-mono-num font-semibold transition-all shrink-0 ${
                activeTab === 'streaks' ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-800'
              }`}
              title="Current Streak & Milestones"
            >
              <Flame className={`w-3.5 h-3.5 ${activeTab === 'streaks' ? 'text-white' : 'text-amber-500'}`} />
              <span>{streaks.currentStreak}d</span>
            </button>

            <button
              onClick={() => onSelectTab('water')}
              className={`h-8 inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 rounded-full text-[11px] font-mono-num font-semibold transition-all shrink-0 ${
                activeTab === 'water' ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-800'
              }`}
              title="Daily Hydration"
            >
              <Droplets className={`w-3.5 h-3.5 ${activeTab === 'water' ? 'text-white' : 'text-blue-600'}`} />
              <span>{waterPct}%</span>
            </button>

            <PWAInstallButton
              isInstalled={isPWAInstalled}
              onOpenInstallModal={onOpenInstallModal}
            />

            <div className="hidden sm:flex items-center">
              <GoogleAuthButton
                user={authUser}
                onOpenLogin={onOpenLogin}
                onSignOut={onSignOut}
              />
            </div>

            <button
              onClick={onOpenNotifications}
              className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full neu-btn-soft text-slate-600 inline-flex items-center justify-center transition-all shrink-0"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-mono-num font-bold flex items-center justify-center">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>

            <button
              onClick={onOpenProfile}
              className="w-8 h-8 md:w-auto md:h-9 inline-flex items-center justify-center gap-2 rounded-full neu-btn-soft md:px-3 text-xs font-semibold text-slate-700 transition-all shrink-0"
              aria-label="Open profile"
            >
              {authUser?.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={profile.name}
                  className="w-8 h-8 md:w-6 md:h-6 rounded-full object-cover border border-white shadow-sm"
                />
              ) : (
                <UserCircle2 className="w-5 h-5 text-blue-600" />
              )}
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
