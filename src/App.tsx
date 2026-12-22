import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Dumbbell,
  Settings as SettingsIcon,
} from 'lucide-react';
import { ExercisesView } from './components/ExercisesView';
import { ExerciseModal } from './components/ExerciseModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Onboarding } from './components/Onboarding';
import { PlanView } from './components/PlanView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReportView } from './components/ReportView';
import { SettingsView } from './components/SettingsView';
import { TodayView } from './components/TodayView';
import { WorkoutSession } from './components/WorkoutSession';
import {
  displayToKg,
  getTodayDayKey,
  getWeekKey,
  uid,
} from './data/constants';
import {
  ActiveSession,
  AppView,
  CompletedWorkoutLog,
  DayKey,
  GyroStore,
  ProgressionEntry,
  ScoreAction,
  ThemeSettings,
  UserProfile,
  WeeklyPlan,
} from './types/gyro';
import { generateWeeklyPlan } from './utils/planEngine';
import { getProgressionSuggestion } from './utils/progression';
import { applyScoreAction, evaluateWeeklyPlan } from './utils/scoreEngine';
import { clearStore, createDefaultStore, loadStore, saveStore } from './utils/storage';

interface ModalState {
  exerciseId: string;
  onSwap?: (newId: string) => void;
}

export default function App() {
  const [store, setStore] = useState<GyroStore>(() => {
    const loaded = loadStore();
    if (loaded.profile.onboarded && !loaded.plan) {
      return { ...loaded, plan: generateWeeklyPlan(loaded.profile) };
    }
    return loaded;
  });

  const [view, setView] = useState<AppView>('today');
  const [inSessionView, setInSessionView] = useState(false);
  const [modal, setModal] = useState<ModalState | null>(null);

  // Sync dark mode class, 8 accent themes, and Android status bar theme-color onto <html>
  useEffect(() => {
    const root = document.documentElement;
    if (store.theme.mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', store.theme.accent);

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        'content',
        store.theme.mode === 'dark' ? '#080b10' : '#f5f7fa'
      );
    }
  }, [store.theme]);

  // Android hardware / gesture back button support
  useEffect(() => {
    const handlePopState = () => {
      if (modal) {
        setModal(null);
      } else if (inSessionView) {
        setInSessionView(false);
      } else if (view !== 'today') {
        setView('today');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [modal, inSessionView, view]);

  useEffect(() => {
    if (modal || inSessionView || view !== 'today') {
      const currentState = window.history.state as { gyroLayer?: string } | null;
      const desiredLayer = modal ? 'modal' : inSessionView ? 'session' : `view:${view}`;
      if (currentState?.gyroLayer !== desiredLayer) {
        window.history.pushState({ gyroLayer: desiredLayer }, '');
      }
    }
  }, [modal, inSessionView, view]);

  // Persist everything locally on device
  useEffect(() => {
    saveStore(store);
  }, [store]);

  const activePlan: WeeklyPlan = useMemo(
    () => store.plan ?? generateWeeklyPlan(store.profile),
    [store.plan, store.profile]
  );

  const score = useMemo(
    () => evaluateWeeklyPlan(activePlan, store.profile),
    [activePlan, store.profile]
  );

  const handleCompleteOnboarding = (profile: UserProfile, startingWeightInput: string) => {
    const newPlan = generateWeeklyPlan(profile);
    const bodyweights = [...store.bodyweights];
    const parsed = parseFloat(startingWeightInput);
    if (Number.isFinite(parsed) && parsed >= 20 && parsed <= 400) {
      const weekKey = getWeekKey();
      const filtered = bodyweights.filter((b) => b.weekKey !== weekKey);
      filtered.push({
        weekKey,
        weightKg: Math.round(displayToKg(parsed, profile.unit) * 10) / 10,
        recordedAt: new Date().toISOString(),
      });
      setStore((prev) => ({
        ...prev,
        profile,
        plan: newPlan,
        bodyweights: filtered,
      }));
    } else {
      setStore((prev) => ({
        ...prev,
        profile,
        plan: newPlan,
      }));
    }
    setView('today');
  };

  const handleStartSession = (day: DayKey, quickMode: boolean) => {
    const dayPlan = activePlan.days.find((d) => d.day === day);
    if (!dayPlan || dayPlan.isRest || dayPlan.exercises.length === 0) return;

    const chosenExercises = quickMode
      ? dayPlan.exercises.slice(0, Math.max(2, Math.min(3, dayPlan.exercises.length - 1)))
      : dayPlan.exercises;

    const session: ActiveSession = {
      id: uid('sess'),
      day,
      dayLabel: dayPlan.label,
      startedAt: new Date().toISOString(),
      quickMode,
      exercises: chosenExercises.map((e) => {
        const sug = getProgressionSuggestion(e.exerciseId, e.sets, e.reps, store.progression);
        return {
          ...e,
          sets: sug.sets,
          reps: sug.reps,
        };
      }),
      completedUids: [],
      selectedUid: chosenExercises[0]?.uid ?? null,
      restTimerEndAt: null,
      restDuration: 90,
    };

    setStore((prev) => ({ ...prev, activeSession: session }));
    setInSessionView(true);
  };

  const handlePrimaryHeaderAction = () => {
    if (store.activeSession) {
      setInSessionView(true);
      return;
    }
    const todayKey = getTodayDayKey();
    const todayPlan = activePlan.days.find((d) => d.day === todayKey && !d.isRest && d.exercises.length > 0);
    const nextDay = todayPlan ?? activePlan.days.find((d) => !d.isRest && d.exercises.length > 0);
    if (nextDay) {
      handleStartSession(nextDay.day, false);
    } else {
      setView('plan');
    }
  };

  const handleUpdateSession = (next: ActiveSession) => {
    setStore((prev) => ({ ...prev, activeSession: next }));
  };

  const handleDiscardSession = () => {
    setStore((prev) => ({ ...prev, activeSession: null }));
    setInSessionView(false);
  };

  const handleFinishSession = (durationMinutes: number) => {
    const sess = store.activeSession;
    if (!sess) return;

    const completedItems = sess.exercises.filter((e) => sess.completedUids.includes(e.uid));
    const weekKey = getWeekKey();
    const nowIso = new Date().toISOString();

    const updatedProgression: Record<string, ProgressionEntry> = { ...store.progression };
    for (const item of completedItems) {
      const prevEntry = updatedProgression[item.exerciseId];
      const loggedSets = sess.quickMode ? Math.max(2, item.sets - 1) : item.sets;
      updatedProgression[item.exerciseId] = {
        lastSets: loggedSets,
        lastReps: item.reps,
        completedCount: (prevEntry?.completedCount ?? 0) + 1,
        lastDate: nowIso,
      };
    }

    const newLog: CompletedWorkoutLog = {
      id: uid('log'),
      weekKey,
      day: sess.day,
      dayLabel: sess.dayLabel,
      completedAt: nowIso,
      durationMinutes,
      quickMode: sess.quickMode,
      exercises: completedItems.map((e) => ({
        exerciseId: e.exerciseId,
        sets: sess.quickMode ? Math.max(2, e.sets - 1) : e.sets,
        reps: e.reps,
      })),
    };

    setStore((prev) => ({
      ...prev,
      progression: updatedProgression,
      logs: completedItems.length > 0 ? [...prev.logs, newLog] : prev.logs,
      activeSession: null,
    }));
    setInSessionView(false);
    setView('report');
  };

  const handleUpdatePlan = (nextPlan: WeeklyPlan) => {
    setStore((prev) => ({ ...prev, plan: nextPlan }));
  };

  const handleApplyScoreAction = (action: ScoreAction) => {
    const updated = applyScoreAction(activePlan, action);
    setStore((prev) => ({ ...prev, plan: updated }));
  };

  const handleRebuildPlan = () => {
    const rebuilt = generateWeeklyPlan(store.profile);
    setStore((prev) => ({ ...prev, plan: rebuilt }));
  };

  const handleSaveBodyweight = (weekKey: string, weightKg: number) => {
    const rounded = Math.round(weightKg * 10) / 10;
    setStore((prev) => {
      const others = prev.bodyweights.filter((b) => b.weekKey !== weekKey);
      return {
        ...prev,
        bodyweights: [
          ...others,
          { weekKey, weightKg: rounded, recordedAt: new Date().toISOString() },
        ],
      };
    });
  };

  const handleUpdateTheme = (theme: ThemeSettings) => {
    setStore((prev) => ({ ...prev, theme }));
  };

  const handleUpdateProfileAndRebuild = (profile: UserProfile) => {
    const shouldRebuild =
      profile.daysPerWeek !== store.profile.daysPerWeek ||
      profile.sessionLength !== store.profile.sessionLength ||
      profile.equipment !== store.profile.equipment ||
      profile.goal !== store.profile.goal ||
      profile.experience !== store.profile.experience;

    setStore((prev) => ({
      ...prev,
      profile,
      plan: shouldRebuild ? generateWeeklyPlan(profile) : prev.plan,
    }));
  };

  const handleRerunOnboarding = () => {
    setStore((prev) => ({
      ...prev,
      profile: { ...prev.profile, onboarded: false },
    }));
  };

  const handleResetAllData = () => {
    clearStore();
    setInSessionView(false);
    setView('today');
    setStore(createDefaultStore());
  };

  // First-time Onboarding Gate
  if (!store.profile.onboarded) {
    return (
      <Onboarding
        initialProfile={store.profile}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  // Active Guided Workout Full View
  if (inSessionView && store.activeSession) {
    return (
      <>
        <WorkoutSession
          session={store.activeSession}
          equipmentTier={store.profile.equipment}
          progression={store.progression}
          restSound={store.theme.restSound}
          onUpdateSession={handleUpdateSession}
          onExitPause={() => setInSessionView(false)}
          onDiscard={handleDiscardSession}
          onFinish={handleFinishSession}
          onOpenExerciseSwap={(exerciseId, onSwap) => setModal({ exerciseId, onSwap })}
        />
        <ExerciseModal
          exerciseId={modal?.exerciseId ?? null}
          equipmentTier={store.profile.equipment}
          onClose={() => setModal(null)}
          onSelectExercise={(id) => setModal((m) => (m ? { ...m, exerciseId: id } : { exerciseId: id }))}
          onSwapWith={modal?.onSwap}
          swapLabel="Swap into workout"
        />
        <OfflineIndicator />
      </>
    );
  }

  const navItems: Array<{ id: AppView; label: string; icon: typeof Dumbbell }> = [
    { id: 'today', label: 'Today', icon: Dumbbell },
    { id: 'plan', label: 'Plan', icon: CalendarDays },
    { id: 'exercises', label: 'Exercises', icon: BookOpen },
    { id: 'report', label: 'Report', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const mobileTabs = navItems.slice(0, 4);

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* Desktop Top Bar (3-zone contract) + Compact Mobile Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/88 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 md:h-16">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setView('today')}
            className="font-display text-xl font-bold tracking-tight text-[var(--text)] whitespace-nowrap shrink-0"
          >
            Gyro
          </button>

          {/* Zone 2: 5 clean single-line text nav links (desktop) */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[var(--text)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute -bottom-[19px] left-0 right-0 h-[2px] rounded-full bg-[var(--accent)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (desktop) / Install + Settings icon (mobile) */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={handlePrimaryHeaderAction}
              className="hidden md:inline-flex min-h-[40px] items-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              {store.activeSession ? 'Resume Workout' : 'Start Workout'}
            </button>
            <button
              type="button"
              onClick={() => setView('settings')}
              aria-label="Open settings"
              className={`flex md:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors ${
                view === 'settings' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <SettingsIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-12">
        {view === 'today' && (
          <TodayView
            profile={store.profile}
            plan={activePlan}
            score={score}
            progression={store.progression}
            logs={store.logs}
            bodyweights={store.bodyweights}
            activeSession={store.activeSession}
            onStartSession={handleStartSession}
            onResumeSession={() => setInSessionView(true)}
            onDiscardSession={handleDiscardSession}
            onNavigate={setView}
            onOpenExercise={(id) => setModal({ exerciseId: id })}
          />
        )}

        {view === 'plan' && (
          <PlanView
            profile={store.profile}
            plan={activePlan}
            score={score}
            onUpdatePlan={handleUpdatePlan}
            onApplyAction={handleApplyScoreAction}
            onRebuildPlan={handleRebuildPlan}
            onOpenExercise={(exerciseId, onSwap) => setModal({ exerciseId, onSwap })}
          />
        )}

        {view === 'exercises' && (
          <ExercisesView
            equipmentTier={store.profile.equipment}
            onOpenExercise={(id) => setModal({ exerciseId: id })}
          />
        )}

        {view === 'report' && (
          <ReportView
            profile={store.profile}
            plan={activePlan}
            logs={store.logs}
            bodyweights={store.bodyweights}
            onSaveBodyweight={handleSaveBodyweight}
          />
        )}

        {view === 'settings' && (
          <SettingsView
            profile={store.profile}
            theme={store.theme}
            onUpdateTheme={handleUpdateTheme}
            onUpdateProfileAndRebuild={handleUpdateProfileAndRebuild}
            onRerunOnboarding={handleRerunOnboarding}
            onResetAllData={handleResetAllData}
          />
        )}
      </main>

      {/* Quiet desktop footer */}
      <footer className="hidden md:block border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 text-xs text-[var(--text-subtle)]">
          <span>Gyro · Stored locally on your device</span>
          <span>Gyro’s guidance is educational and is not medical advice.</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation (4 tabs, h-16 <= 15% cap with h-14 header) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] bg-[var(--bg)]/92 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-subtle)]'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[10px] font-medium tracking-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Shared Exercise Guide Modal */}
      <ExerciseModal
        exerciseId={modal?.exerciseId ?? null}
        equipmentTier={store.profile.equipment}
        onClose={() => setModal(null)}
        onSelectExercise={(id) =>
          setModal((m) => (m ? { ...m, exerciseId: id } : { exerciseId: id }))
        }
        onSwapWith={modal?.onSwap}
      />

      <OfflineIndicator />
    </div>
  );
}
