import { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, CalendarDays, Camera, Dumbbell, Flame, LayoutDashboard } from 'lucide-react';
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
  createFreshProfile,
  DEFAULT_FOOD_LOGS,
  DEFAULT_MEAL_PLAN,
  DEFAULT_MILESTONES,
  DEFAULT_STREAKS,
  DEFAULT_WATER_REMINDERS,
  DEFAULT_WEIGHT_LOGS,
  DEFAULT_WORKOUT_PLAN
} from './data/mockData';
import { calculateBMI, recomputeProfileTargets, sanitizeAndRecomputeProfile } from './utils/calculator';
import { getLocalDateKey } from './utils/date';
import {
  dispatchBrowserNotification,
  getNotificationPermissionStatus,
  isAndroidNativeNotifications,
  loadNotifications,
  loadNotificationSettings,
  requestBrowserNotificationPermission,
  saveNotifications,
  saveNotificationSettings
} from './utils/notifications';
import { soundEngine } from './utils/sound';
import { AuthUser, signOutAccount, subscribeAuthState } from './utils/auth';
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

function getStorageKeys(userScope: string) {
  const prefix = `nutripulse_${userScope}`;
  return {
    profile: `${prefix}_profile`,
    foodLogs: `${prefix}_food_logs`,
    waterLog: `${prefix}_water_log`,
    waterReminders: `${prefix}_water_reminders`,
    mealPlan: `${prefix}_meal_plan`,
    workoutPlan: `${prefix}_workout_plan`,
    weightLogs: `${prefix}_weight_logs`,
    streaks: `${prefix}_streaks`,
    milestones: `${prefix}_milestones`
  };
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorageSafe<T>(key: string, value: T, sanitizeOnQuota?: (val: T) => T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    if (sanitizeOnQuota) {
      try {
        localStorage.setItem(key, JSON.stringify(sanitizeOnQuota(value)));
      } catch {
        // Storage unavailable or full even after pruning thumbnails
      }
    }
  }
}

interface AuthenticatedAppProps {
  userScope: string;
  authUser: AuthUser | null;
  onOpenLogin: () => void;
  onSignOut: () => Promise<void>;
}

function AuthenticatedApp({
  userScope,
  authUser,
  onOpenLogin,
  onSignOut
}: AuthenticatedAppProps) {
  const todayIso = getLocalDateKey();
  const keys = getStorageKeys(userScope);
  const isBrandNewUser = !localStorage.getItem(keys.profile);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [profile, setProfile] = useState<UserProfile>(() =>
    sanitizeAndRecomputeProfile(
      readStorage(
        keys.profile,
        createFreshProfile(authUser?.displayName || authUser?.email?.split('@')[0] || 'User')
      )
    )
  );
  const [foodLogs, setFoodLogs] = useState<FoodLogEntry[]>(() =>
    readStorage(keys.foodLogs, DEFAULT_FOOD_LOGS)
  );
  const [waterLog, setWaterLog] = useState<WaterLog>(() => {
    const stored = readStorage<WaterLog>(keys.waterLog, {
      date: todayIso,
      consumedMl: 0,
      entries: []
    });
    return stored.date === todayIso ? stored : { date: todayIso, consumedMl: 0, entries: [] };
  });
  const [waterReminders, setWaterReminders] = useState<WaterReminder[]>(() =>
    readStorage(keys.waterReminders, DEFAULT_WATER_REMINDERS)
  );
  const [mealPlan, setMealPlan] = useState<WeeklyMealPlan>(() =>
    readStorage(keys.mealPlan, DEFAULT_MEAL_PLAN)
  );
  const [workoutPlan, setWorkoutPlan] = useState<WeeklyWorkoutPlan>(() =>
    readStorage(keys.workoutPlan, DEFAULT_WORKOUT_PLAN)
  );
  const [weightLogs, setWeightLogs] = useState<WeightLogEntry[]>(() =>
    readStorage(keys.weightLogs, DEFAULT_WEIGHT_LOGS)
  );
  const [streaks, setStreaks] = useState<StreakState>(() =>
    readStorage(keys.streaks, DEFAULT_STREAKS)
  );
  const [milestones, setMilestones] = useState<Milestone[]>(() =>
    readStorage(keys.milestones, DEFAULT_MILESTONES)
  );

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(() =>
    loadNotificationSettings()
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() => loadNotifications());
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);

  const [showProfileModal, setShowProfileModal] = useState(
    isBrandNewUser || !profile.profileConfigured
  );
  const [showManualFoodModal, setShowManualFoodModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const { canNativeInstall, isInstalled, promptInstall } = usePWAInstall();

  // Persist user-scoped state safely to localStorage
  useEffect(() => writeStorageSafe(keys.profile, profile), [keys.profile, profile]);
  useEffect(
    () =>
      writeStorageSafe(keys.foodLogs, foodLogs, (logs) =>
        logs.map((entry, idx) => (idx < 10 ? entry : { ...entry, photoUrl: undefined }))
      ),
    [keys.foodLogs, foodLogs]
  );
  useEffect(() => writeStorageSafe(keys.waterLog, waterLog), [keys.waterLog, waterLog]);
  useEffect(
    () => writeStorageSafe(keys.waterReminders, waterReminders),
    [keys.waterReminders, waterReminders]
  );
  useEffect(() => writeStorageSafe(keys.mealPlan, mealPlan), [keys.mealPlan, mealPlan]);
  useEffect(
    () => writeStorageSafe(keys.workoutPlan, workoutPlan),
    [keys.workoutPlan, workoutPlan]
  );
  useEffect(
    () => writeStorageSafe(keys.weightLogs, weightLogs),
    [keys.weightLogs, weightLogs]
  );
  useEffect(() => writeStorageSafe(keys.streaks, streaks), [keys.streaks, streaks]);
  useEffect(
    () => writeStorageSafe(keys.milestones, milestones),
    [keys.milestones, milestones]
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

  const waterConsumedRef = useRef(waterLog.consumedMl);
  waterConsumedRef.current = waterLog.consumedMl;

  useNotificationScheduler(
    notificationSettings,
    pushNotification,
    waterReminders,
    waterLog.consumedMl,
    profile.waterTargetMl
  );

  useEffect(() => {
    if (!notificationSettings.enabled || !isAndroidNativeNotifications()) return;
    if (getNotificationPermissionStatus() !== 'default') return;
    try {
      if (sessionStorage.getItem('nutripulse_notif_prompted') === '1') return;
      sessionStorage.setItem('nutripulse_notif_prompted', '1');
    } catch {
      // Ignore storage error
    }
    void requestBrowserNotificationPermission();
  }, [notificationSettings.enabled]);

  const handleSendTestNotification = () => {
    const title = 'NutriPulse AI Reminder';
    const body = 'Alerts, sound chimes, and meal/hydration reminders are active!';
    if (notificationSettings.soundEnabled) soundEngine.playNotification();
    dispatchBrowserNotification(title, body);
    pushNotification({ title, body, type: 'system' });
  };

  const handleSendWaterTestNotification = () => {
    const remainingMl = Math.max(0, profile.waterTargetMl - waterLog.consumedMl);
    const title = remainingMl > 0 ? 'Water Reminder' : 'Hydration Goal Completed!';
    const body =
      remainingMl > 0
        ? `Drink a 250 ml glass now — ${remainingMl.toLocaleString()} ml left to reach your ${profile.waterTargetMl.toLocaleString()} ml goal.`
        : `Awesome! You completed ${waterLog.consumedMl.toLocaleString()} / ${profile.waterTargetMl.toLocaleString()} ml today.`;
    if (notificationSettings.soundEnabled) {
      if (remainingMl > 0) soundEngine.playWater();
      else soundEngine.playSuccess();
    }
    dispatchBrowserNotification(title, body);
    pushNotification({ title, body, type: 'hydration' });
  };

  const awardXpAndUnlock = useCallback(
    (xpAmount: number, milestoneId?: string) => {
      setStreaks((prev) => {
        const nextXp = prev.xp + xpAmount;
        const dayIdx = (new Date().getDay() + 6) % 7;
        const nextWeekly = [...prev.weeklyActiveDays];
        nextWeekly[dayIdx] = true;
        const isNewDay = prev.lastActiveDate !== todayIso;
        const nextStreak = isNewDay ? prev.currentStreak + 1 : Math.max(1, prev.currentStreak);

        return {
          ...prev,
          xp: nextXp,
          level: Math.floor(nextXp / 250) + 1,
          currentStreak: nextStreak,
          longestStreak: Math.max(prev.longestStreak, nextStreak),
          lastActiveDate: todayIso,
          weeklyActiveDays: nextWeekly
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
              return { ...m, unlocked: true, unlockedAt: todayIso };
            }
            return m;
          })
        );
      }
    },
    [pushNotification, todayIso]
  );

  const handleAddFoodLog = (entry: Omit<FoodLogEntry, 'id' | 'timestamp'>) => {
    const newEntry: FoodLogEntry = {
      ...entry,
      id: `food-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString()
    };
    setFoodLogs((prev) => [newEntry, ...prev]);
    if (notificationSettings.soundEnabled) soundEngine.playSuccess();
    awardXpAndUnlock(25, entry.source === 'ai_scan' ? 'ms-ai-scanner' : 'ms-first-log');
    if (entry.source === 'ai_scan') {
      setActiveTab('dashboard');
    }
  };

  const handleSaveProfile = (updated: UserProfile) => {
    setProfile(sanitizeAndRecomputeProfile({ ...updated, profileConfigured: true }));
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
    const prevConsumed = waterConsumedRef.current;
    const nextConsumed = prevConsumed + amountMl;
    waterConsumedRef.current = nextConsumed;

    const justCompletedGoal =
      prevConsumed < profile.waterTargetMl && nextConsumed >= profile.waterTargetMl;

    if (notificationSettings.soundEnabled) {
      if (justCompletedGoal) soundEngine.playSuccess();
      else soundEngine.playWater();
    }

    setWaterLog((prev) => ({
      date: todayIso,
      consumedMl: prev.consumedMl + amountMl,
      entries: [
        ...prev.entries,
        { id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, amountMl, timestamp: new Date().toISOString() }
      ]
    }));

    if (justCompletedGoal) {
      awardXpAndUnlock(50, 'ms-hydration-hero');
      const title = 'Hydration Goal Completed!';
      const body = `Daily target reached (${nextConsumed.toLocaleString()} / ${profile.waterTargetMl.toLocaleString()} ml). Great job staying hydrated!`;
      dispatchBrowserNotification(title, body);
      pushNotification({ title, body, type: 'hydration' });
    }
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
    const { bmi } = calculateBMI(weightKg, profile.heightCm);
    const entry: WeightLogEntry = {
      id: `wl-${Date.now()}`,
      date: todayIso,
      weightKg,
      bmi,
      note
    };
    setWeightLogs((prev) => [...prev, entry]);
    setProfile((prev) =>
      recomputeProfileTargets({
        ...prev,
        weightKg,
        customCalories: null,
        dailyBurnTarget: undefined,
        profileConfigured: true
      })
    );
    if (notificationSettings.soundEnabled) soundEngine.playSuccess();
    awardXpAndUnlock(30);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const todayFoodLogs = foodLogs.filter((entry) => getLocalDateKey(entry.timestamp) === todayIso);

  return (
    <div className="min-h-screen bg-mesh text-slate-800 pb-28 md:pb-12 overflow-x-clip">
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
        onOpenLogin={onOpenLogin}
        onSignOut={onSignOut}
      />

      <main className="max-w-7xl w-full min-w-0 mx-auto px-3.5 sm:px-6 pt-3 sm:pt-6">
        {activeTab === 'dashboard' && (
          <Dashboard
            profile={profile}
            foodLogs={todayFoodLogs}
            waterLog={waterLog}
            weightLogs={weightLogs}
            onNavigate={setActiveTab}
            onOpenManualFood={() => setShowManualFoodModal(true)}
            onOpenProfile={() => setShowProfileModal(true)}
            onOpenNotifications={() => setShowNotificationModal(true)}
            onDeleteFoodLog={handleDeleteFoodLog}
            onAddWater={handleAddWater}
            onAddWeightLog={handleAddWeightLog}
            onSaveProfile={handleSaveProfile}
          />
        )}

        {activeTab === 'coach' && (
          <AiNutritionCoach profile={profile} userScope={userScope} />
        )}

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
            notificationSettings={notificationSettings}
            onUpdateNotificationSettings={setNotificationSettings}
            onTestWaterNotification={handleSendWaterTestNotification}
            onAddWater={handleAddWater}
            onResetWater={handleResetWater}
            onToggleReminder={handleToggleWaterReminder}
            onOpenNotifications={() => setShowNotificationModal(true)}
          />
        )}

        {activeTab === 'streaks' && (
          <StreaksAndMilestones streaks={streaks} milestones={milestones} />
        )}

        {activeTab === 'reports' && (
          <WeeklyReports profile={profile} foodLogs={foodLogs} waterLog={waterLog} />
        )}
      </main>

      {/* Floating Dock Mobile Navigation */}
      <nav
        aria-label="Primary navigation"
        className="no-print md:hidden fixed bottom-3 inset-x-0 z-40 flex justify-center px-3 pointer-events-none"
      >
        <div className="pointer-events-auto glass-card rounded-full px-2.5 py-1.5 flex items-center gap-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            aria-label="Today"
            aria-current={activeTab === 'dashboard' ? 'page' : undefined}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 ${
              activeTab === 'dashboard' ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-600'
            }`}
          >
            <LayoutDashboard className="w-[18px] h-[18px]" />
          </button>

          <button
            onClick={() => setActiveTab('coach')}
            aria-label="AI Coach"
            aria-current={activeTab === 'coach' ? 'page' : undefined}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 ${
              activeTab === 'coach' ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-600'
            }`}
          >
            <Bot className="w-[18px] h-[18px]" />
          </button>

          <button
            onClick={() => setActiveTab('scanner')}
            aria-label="Scan AI"
            aria-current={activeTab === 'scanner' ? 'page' : undefined}
            className={`w-11 h-11 rounded-full neu-btn-primary text-white flex items-center justify-center transition-transform duration-150 active:scale-95 ${
              activeTab === 'scanner' ? 'ring-2 ring-white shadow-lg scale-105' : ''
            }`}
          >
            <Camera className="w-5 h-5" />
          </button>

          <button
            onClick={() => setActiveTab('mealprep')}
            aria-label="Meals"
            aria-current={activeTab === 'mealprep' ? 'page' : undefined}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 ${
              activeTab === 'mealprep' ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-600'
            }`}
          >
            <CalendarDays className="w-[18px] h-[18px]" />
          </button>

          <button
            onClick={() => setActiveTab('workout')}
            aria-label="Workouts"
            aria-current={activeTab === 'workout' ? 'page' : undefined}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 ${
              activeTab === 'workout' ? 'neu-btn-primary text-white' : 'neu-btn-soft text-slate-600'
            }`}
          >
            <Dumbbell className="w-[18px] h-[18px]" />
          </button>
        </div>
      </nav>

      {/* Modals */}
      {showProfileModal && (
        <ProfileModal
          profile={profile}
          authUser={authUser}
          onSave={handleSaveProfile}
          onOpenLogin={onOpenLogin}
          onSignOut={onSignOut}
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
          onSendTestNotification={handleSendTestNotification}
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

export default function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nutripulse_guest_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    localStorage.setItem('nutripulse_guest_mode', String(guestMode));
  }, [guestMode]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-mesh flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="w-11 h-11 rounded-2xl neu-btn-primary flex items-center justify-center animate-pulse">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <span className="text-xs text-slate-500 font-medium">Checking session...</span>
        </div>
      </div>
    );
  }

  if (!authUser && !guestMode) {
    return <LoginPage onContinueAsGuest={() => setGuestMode(true)} />;
  }

  const userScope = authUser?.uid || 'guest';

  return (
    <AuthenticatedApp
      key={userScope}
      userScope={userScope}
      authUser={authUser}
      onOpenLogin={() => setGuestMode(false)}
      onSignOut={async () => {
        await signOutAccount();
        setGuestMode(false);
      }}
    />
  );
}
