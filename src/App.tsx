import { useCallback, useEffect, useState } from 'react';
import { Bot, CalendarDays, Camera, Dumbbell, Flame, LayoutDashboard } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ActiveTab,
  AppNotification,
  FoodLogEntry,
  Milestone,
  NotificationSettings,
  PlannedMeal,
  StreakState,
  UserProfile,
  WaterLog,
  WaterReminder,
  WeeklyMealPlan,
  WeeklyWorkoutPlan,
  WeightLogEntry
} from './types';
import {
  DEFAULT_FOOD_LOGS,
  DEFAULT_MEAL_PLAN,
  DEFAULT_MILESTONES,
  DEFAULT_PROFILE,
  DEFAULT_STREAKS,
  DEFAULT_WATER_REMINDERS,
  DEFAULT_WEIGHT_LOGS,
  DEFAULT_WORKOUT_PLAN
} from './data/mockData';
import { calculateBMI } from './utils/calculator';
import {
  loadNotifications,
  loadNotificationSettings,
  saveNotifications,
  saveNotificationSettings
} from './utils/notifications';
import { soundEngine } from './utils/sound';
import { signOutAccount, subscribeAuthState } from './utils/auth';
import { useNotificationScheduler } from './hooks/useNotificationScheduler';
import { usePWAInstall } from './hooks/usePWAInstall';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { AiNutritionCoach } from './components/AiNutritionCoach';
import { AiPhotoScanner } from './components/AiPhotoScanner';
import { MealPrepPlanner } from './components/MealPrepPlanner';
import { WorkoutPlanner } from './components/WorkoutPlanner';
import { WaterTracker } from './components/WaterTracker';
import { StreaksAndMilestones } from './components/StreaksAndMilestones';
import { WeeklyReports } from './components/WeeklyReports';
import { ProfileModal } from './components/ProfileModal';
import { ManualFoodModal } from './components/ManualFoodModal';
import { NotificationModal } from './components/NotificationModal';
import { NotificationToast } from './components/NotificationToast';
import { InstallAppModal } from './components/InstallAppModal';
import { LoginPage } from './components/LoginPage';

const STORAGE_KEYS = {
  profile: 'nutripulse_profile',
  foodLogs: 'nutripulse_food_logs',
  waterLog: 'nutripulse_water_log',
  waterReminders: 'nutripulse_water_reminders',
  mealPlan: 'nutripulse_meal_plan',
  workoutPlan: 'nutripulse_workout_plan',
  weightLogs: 'nutripulse_weight_logs',
  streaks: 'nutripulse_streaks',
  milestones: 'nutripulse_milestones'
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const todayIso = new Date().toISOString().split('T')[0];

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [profile, setProfile] = useState<UserProfile>(() =>
    readStorage(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );
  const [foodLogs, setFoodLogs] = useState<FoodLogEntry[]>(() =>
    readStorage(STORAGE_KEYS.foodLogs, DEFAULT_FOOD_LOGS)
  );
  const [waterLog, setWaterLog] = useState<WaterLog>(() => {
    const stored = readStorage<WaterLog>(STORAGE_KEYS.waterLog, {
      date: todayIso,
      consumedMl: 750,
      entries: []
    });
    return stored.date === todayIso ? stored : { date: todayIso, consumedMl: 0, entries: [] };
  });
  const [waterReminders, setWaterReminders] = useState<WaterReminder[]>(() =>
    readStorage(STORAGE_KEYS.waterReminders, DEFAULT_WATER_REMINDERS)
  );
  const [mealPlan, setMealPlan] = useState<WeeklyMealPlan>(() =>
    readStorage(STORAGE_KEYS.mealPlan, DEFAULT_MEAL_PLAN)
  );
  const [workoutPlan, setWorkoutPlan] = useState<WeeklyWorkoutPlan>(() =>
    readStorage(STORAGE_KEYS.workoutPlan, DEFAULT_WORKOUT_PLAN)
  );
  const [weightLogs, setWeightLogs] = useState<WeightLogEntry[]>(() =>
    readStorage(STORAGE_KEYS.weightLogs, DEFAULT_WEIGHT_LOGS)
  );
  const [streaks, setStreaks] = useState<StreakState>(() =>
    readStorage(STORAGE_KEYS.streaks, DEFAULT_STREAKS)
  );
  const [milestones, setMilestones] = useState<Milestone[]>(() =>
    readStorage(STORAGE_KEYS.milestones, DEFAULT_MILESTONES)
  );

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(() =>
    loadNotificationSettings()
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() => loadNotifications());
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showManualFoodModal, setShowManualFoodModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nutripulse_guest_mode') === 'true';
    } catch {
      return false;
    }
  });

  const { canNativeInstall, isInstalled, promptInstall } = usePWAInstall();

  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user?.displayName) {
        setProfile((prev) =>
          prev.name === 'Alex' ? { ...prev, name: user.displayName || prev.name } : prev
        );
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    localStorage.setItem('nutripulse_guest_mode', String(guestMode));
  }, [guestMode]);

  // Persist state to localStorage
  useEffect(() => localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile)), [profile]);
  useEffect(() => localStorage.setItem(STORAGE_KEYS.foodLogs, JSON.stringify(foodLogs)), [foodLogs]);
  useEffect(() => localStorage.setItem(STORAGE_KEYS.waterLog, JSON.stringify(waterLog)), [waterLog]);
  useEffect(
    () => localStorage.setItem(STORAGE_KEYS.waterReminders, JSON.stringify(waterReminders)),
    [waterReminders]
  );
  useEffect(() => localStorage.setItem(STORAGE_KEYS.mealPlan, JSON.stringify(mealPlan)), [mealPlan]);
  useEffect(
    () => localStorage.setItem(STORAGE_KEYS.workoutPlan, JSON.stringify(workoutPlan)),
    [workoutPlan]
  );
  useEffect(
    () => localStorage.setItem(STORAGE_KEYS.weightLogs, JSON.stringify(weightLogs)),
    [weightLogs]
  );
  useEffect(() => localStorage.setItem(STORAGE_KEYS.streaks, JSON.stringify(streaks)), [streaks]);
  useEffect(
    () => localStorage.setItem(STORAGE_KEYS.milestones, JSON.stringify(milestones)),
    [milestones]
  );
  useEffect(() => saveNotificationSettings(notificationSettings), [notificationSettings]);
  useEffect(() => saveNotifications(notifications), [notifications]);

  const pushNotification = useCallback(
    (payload: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => {
      const item: AppNotification = {
        ...payload,
        id: `notif-${Date.now()}`,
        timestamp: new Date().toISOString(),
        read: false
      };
      setNotifications((prev) => [item, ...prev].slice(0, 50));
      setActiveToast(item);
      window.setTimeout(() => {
        setActiveToast((curr) => (curr?.id === item.id ? null : curr));
      }, 5000);
    },
    []
  );

  useNotificationScheduler(notificationSettings, pushNotification);

  const awardXpAndUnlock = useCallback(
    (xpAmount: number, milestoneId?: string) => {
      setStreaks((prev) => {
        const nextXp = prev.xp + xpAmount;
        return {
          ...prev,
          xp: nextXp,
          level: Math.floor(nextXp / 250) + 1
        };
      });

      if (milestoneId) {
        setMilestones((prev) =>
          prev.map((m) => {
            if (m.id === milestoneId && !m.unlocked) {
              pushNotification({
                title: `Milestone Unlocked: ${m.title}`,
                body: `You earned +${m.xpReward} XP!`,
                type: 'milestone'
              });
              return { ...m, unlocked: true, unlockedAt: new Date().toISOString().split('T')[0] };
            }
            return m;
          })
        );
      }
    },
    [pushNotification]
  );

  const handleAddFoodLog = (entry: Omit<FoodLogEntry, 'id' | 'timestamp'>) => {
    const newEntry: FoodLogEntry = {
      ...entry,
      id: `food-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    setFoodLogs((prev) => [newEntry, ...prev]);
    if (notificationSettings.soundEnabled) soundEngine.playSuccess();
    awardXpAndUnlock(25, entry.source === 'ai_scan' ? 'ms-ai-scanner' : 'ms-first-log');
    if (entry.source === 'ai_scan') {
      setActiveTab('dashboard');
    }
  };

  const handleLogPlannedMeal = (meal: PlannedMeal) => {
    handleAddFoodLog({
      mealType: meal.type,
      name: meal.name,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
      fiber: meal.fiber,
      source: 'meal_plan'
    });
    pushNotification({
      title: 'Meal Logged',
      body: `Added ${meal.name} (${meal.calories} kcal) to today’s journal.`,
      type: 'meal'
    });
  };

  const handleDeleteFoodLog = (id: string) => {
    setFoodLogs((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddWater = (amountMl: number) => {
    if (notificationSettings.soundEnabled) soundEngine.playWater();
    setWaterLog((prev) => {
      const nextConsumed = prev.consumedMl + amountMl;
      if (nextConsumed >= profile.waterTargetMl && prev.consumedMl < profile.waterTargetMl) {
        awardXpAndUnlock(50, 'ms-hydration-hero');
      }
      return {
        date: todayIso,
        consumedMl: nextConsumed,
        entries: [
          ...prev.entries,
          { id: `w-${Date.now()}`, amountMl, timestamp: new Date().toISOString() }
        ]
      };
    });
  };

  const handleResetWater = () => {
    setWaterLog({ date: todayIso, consumedMl: 0, entries: [] });
  };

  const handleToggleWaterReminder = (id: string) => {
    setWaterReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleAddWeightLog = (weightKg: number, note?: string) => {
    const { bmi, category } = calculateBMI(weightKg, profile.heightCm);
    const entry: WeightLogEntry = {
      id: `wl-${Date.now()}`,
      date: todayIso,
      weightKg,
      bmi,
      note
    };
    setWeightLogs((prev) => [...prev, entry]);
    setProfile((prev) => ({ ...prev, weightKg, bmi, bmiCategory: category }));
    if (notificationSettings.soundEnabled) soundEngine.playSuccess();
    awardXpAndUnlock(30);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleOpenLogin = () => {
    setGuestMode(false);
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setGuestMode(false);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-mesh flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-300">
          <div className="w-10 h-10 rounded-xl bg-[#ff5708] flex items-center justify-center animate-pulse">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <span className="text-xs text-slate-400">Checking session...</span>
        </div>
      </div>
    );
  }

  if (!authUser && !guestMode) {
    return <LoginPage onContinueAsGuest={() => setGuestMode(true)} />;
  }

  return (
    <div className="min-h-screen bg-mesh text-slate-100 pb-24 md:pb-12">
      <OfflineIndicator />

      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        profile={profile}
        streaks={streaks}
        waterConsumedMl={waterLog.consumedMl}
        unreadNotifications={unreadCount}
        isPWAInstalled={isInstalled}
        authUser={authUser}
        onOpenProfile={() => setShowProfileModal(true)}
        onOpenNotifications={() => setShowNotificationModal(true)}
        onOpenInstallModal={() => setShowInstallModal(true)}
        onOpenLogin={handleOpenLogin}
        onSignOut={handleSignOut}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        {activeTab === 'dashboard' && (
          <Dashboard
            profile={profile}
            foodLogs={foodLogs}
            waterLog={waterLog}
            weightLogs={weightLogs}
            onNavigate={setActiveTab}
            onOpenManualFood={() => setShowManualFoodModal(true)}
            onDeleteFoodLog={handleDeleteFoodLog}
            onAddWater={handleAddWater}
            onAddWeightLog={handleAddWeightLog}
          />
        )}

        {activeTab === 'coach' && <AiNutritionCoach profile={profile} />}

        {activeTab === 'scanner' && (
          <AiPhotoScanner onLogAnalyzedMeal={handleAddFoodLog} />
        )}

        {activeTab === 'mealprep' && (
          <MealPrepPlanner
            profile={profile}
            mealPlan={mealPlan}
            onUpdateMealPlan={setMealPlan}
            onLogPlannedMeal={handleLogPlannedMeal}
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutPlanner
            profile={profile}
            workoutPlan={workoutPlan}
            onUpdateWorkoutPlan={setWorkoutPlan}
            onWorkoutCompleted={() => awardXpAndUnlock(100, 'ms-workout-complete')}
          />
        )}

        {activeTab === 'water' && (
          <WaterTracker
            waterLog={waterLog}
            waterTargetMl={profile.waterTargetMl}
            reminders={waterReminders}
            onAddWater={handleAddWater}
            onResetWater={handleResetWater}
            onToggleReminder={handleToggleWaterReminder}
          />
        )}

        {activeTab === 'streaks' && (
          <StreaksAndMilestones streaks={streaks} milestones={milestones} />
        )}

        {activeTab === 'reports' && (
          <WeeklyReports profile={profile} foodLogs={foodLogs} waterLog={waterLog} />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#090d16]/95 backdrop-blur-xl border-t border-white/10 px-3 py-2 flex items-center justify-around">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            activeTab === 'dashboard' ? 'text-[#ff5708]' : 'text-slate-400'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Today</span>
        </button>

        <button
          onClick={() => setActiveTab('coach')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            activeTab === 'coach' ? 'text-[#4edea3]' : 'text-slate-400'
          }`}
        >
          <Bot className="w-5 h-5" />
          <span>AI Coach</span>
        </button>

        <button
          onClick={() => setActiveTab('scanner')}
          className="-mt-6 w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ff5708] to-[#ff7a33] text-white shadow-lg shadow-[#ff5708]/30 flex flex-col items-center justify-center"
          aria-label="Scan AI"
        >
          <Camera className="w-6 h-6" />
        </button>

        <button
          onClick={() => setActiveTab('mealprep')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            activeTab === 'mealprep' ? 'text-[#ff5708]' : 'text-slate-400'
          }`}
        >
          <CalendarDays className="w-5 h-5" />
          <span>Meals</span>
        </button>

        <button
          onClick={() => setActiveTab('workout')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            activeTab === 'workout' ? 'text-[#ff5708]' : 'text-slate-400'
          }`}
        >
          <Dumbbell className="w-5 h-5" />
          <span>Workouts</span>
        </button>
      </nav>

      {/* Modals */}
      {showProfileModal && (
        <ProfileModal
          profile={profile}
          onSave={setProfile}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {showManualFoodModal && (
        <ManualFoodModal
          onAddFood={handleAddFoodLog}
          onClose={() => setShowManualFoodModal(false)}
        />
      )}

      {showNotificationModal && (
        <NotificationModal
          notifications={notifications}
          settings={notificationSettings}
          onUpdateSettings={setNotificationSettings}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          onClose={() => setShowNotificationModal(false)}
        />
      )}

      {showInstallModal && (
        <InstallAppModal
          canNativeInstall={canNativeInstall}
          onNativeInstall={promptInstall}
          onClose={() => setShowInstallModal(false)}
        />
      )}

      <NotificationToast toast={activeToast} onDismiss={() => setActiveToast(null)} />
    </div>
  );
}
