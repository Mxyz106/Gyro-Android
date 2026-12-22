import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Play, RotateCcw, Zap } from 'lucide-react';
import {
  DAY_LABELS,
  DAY_ORDER,
  EQUIPMENT_KIND_LABELS,
  GOAL_META,
  MUSCLE_LABELS,
  formatWeight,
  getTodayDayKey,
  getWeekKey,
} from '../data/constants';
import { EXERCISE_MAP } from '../data/exercises';
import {
  ActiveSession,
  AppView,
  BodyweightEntry,
  CompletedWorkoutLog,
  DayKey,
  PlanScoreBreakdown,
  ProgressionEntry,
  UserProfile,
  WeeklyPlan,
} from '../types/gyro';
import { getProgressionSuggestion } from '../utils/progression';
import { ExerciseFigure } from './ExerciseFigure';

interface TodayViewProps {
  profile: UserProfile;
  plan: WeeklyPlan;
  score: PlanScoreBreakdown;
  progression: Record<string, ProgressionEntry>;
  logs: CompletedWorkoutLog[];
  bodyweights: BodyweightEntry[];
  activeSession: ActiveSession | null;
  onStartSession: (day: DayKey, quickMode: boolean) => void;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onNavigate: (view: AppView) => void;
  onOpenExercise: (exerciseId: string) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  profile,
  plan,
  score,
  progression,
  logs,
  bodyweights,
  activeSession,
  onStartSession,
  onResumeSession,
  onDiscardSession,
  onNavigate,
  onOpenExercise,
}) => {
  const todayKey = useMemo(() => getTodayDayKey(), []);
  const currentWeek = useMemo(() => getWeekKey(), []);
  const [selectedDay, setSelectedDay] = useState<DayKey>(todayKey);
  const [quickMode, setQuickMode] = useState(false);

  const completedDaysThisWeek = useMemo(() => {
    const s = new Set<DayKey>();
    for (const l of logs) {
      if (l.weekKey === currentWeek) s.add(l.day);
    }
    return s;
  }, [logs, currentWeek]);

  const weekPlannedCount = plan.days.filter((d) => !d.isRest && d.exercises.length > 0).length;
  const weekCompletedCount = logs.filter((l) => l.weekKey === currentWeek).length;
  const latestWeight = [...bodyweights].sort((a, b) => b.weekKey.localeCompare(a.weekKey))[0] ?? null;

  const dayPlan = plan.days.find((d) => d.day === selectedDay) ?? plan.days[0];
  const isToday = selectedDay === todayKey;
  const dayIsDone = completedDaysThisWeek.has(selectedDay);

  const effectiveExercises = useMemo(() => {
    if (!quickMode) return dayPlan.exercises;
    return dayPlan.exercises.slice(0, Math.max(2, Math.min(3, dayPlan.exercises.length - 1)));
  }, [dayPlan.exercises, quickMode]);

  const leadExercise = effectiveExercises[0] ? EXERCISE_MAP[effectiveExercises[0].exerciseId] : null;
  const scoreRingCircumference = 2 * Math.PI * 30;
  const scoreDashOffset = scoreRingCircumference * (1 - score.total / 100);

  return (
    <div className="space-y-8 animate-gyro-enter">
      {/* Interrupted session resume banner */}
      {activeSession && (
        <section className="flex flex-col gap-4 rounded-2xl border border-[var(--accent-line)] bg-[var(--accent-soft)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--accent)]">Workout in progress</p>
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">
              {activeSession.dayLabel}
            </h2>
            <p className="text-xs text-[var(--text-muted)] tabular-nums">
              {activeSession.completedUids.length} of {activeSession.exercises.length} completed
              <span className="mx-1.5" aria-hidden="true">·</span>
              {activeSession.quickMode ? 'Quick mode' : 'Full session'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDiscardSession}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Discard
            </button>
            <button
              type="button"
              onClick={onResumeSession}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4" />
              Resume workout
            </button>
          </div>
        </section>
      )}

      {/* Calm Monday–Sunday strip */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
              {isToday ? 'Today' : DAY_LABELS[selectedDay].full}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {plan.splitName}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {GOAL_META[profile.goal].label}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {profile.sessionLength} min target
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--text-subtle)] tabular-nums">
            {weekCompletedCount} / {weekPlannedCount} sessions done this week
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {DAY_ORDER.map((dk) => {
            const d = plan.days.find((x) => x.day === dk);
            const active = selectedDay === dk;
            const done = completedDaysThisWeek.has(dk);
            const rest = d?.isRest ?? true;
            return (
              <button
                key={dk}
                type="button"
                onClick={() => setSelectedDay(dk)}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-2 text-center transition-all ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                }`}
              >
                <span className="text-[11px] font-medium whitespace-nowrap">
                  {DAY_LABELS[dk].short}
                </span>
                <span className="text-[11px] tabular-nums">
                  {done ? (
                    <Check className="h-3.5 w-3.5 text-[var(--ok)]" aria-label="Completed" />
                  ) : rest ? (
                    <span className="text-[var(--text-subtle)]">Rest</span>
                  ) : (
                    <span className="text-[var(--text-subtle)]">{d?.exercises.length ?? 0}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-column balanced workspace */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Primary Session Card */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:col-span-8 space-y-6">
          {dayPlan.isRest || dayPlan.exercises.length === 0 ? (
            <div className="space-y-4 py-8 text-center">
              <p className="text-xs font-medium text-[var(--accent)]">Recovery day</p>
              <h2 className="font-display text-2xl font-semibold text-[var(--text)]">
                Give your muscles time to rebuild
              </h2>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
                Light walking, hydration, and steady sleep keep tomorrow’s session crisp. Want to adjust the week? Open Plan anytime.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('plan')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-5 text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
                >
                  Open weekly plan
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[var(--text-subtle)]">
                    <span>{dayIsDone ? 'Completed this week' : isToday ? 'Scheduled today' : 'Scheduled'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {effectiveExercises.length} movements
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      ~{quickMode ? Math.max(20, profile.sessionLength - 15) : profile.sessionLength} min
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)]">
                    {dayPlan.label}
                  </h2>
                </div>

                {/* Quick mode toggle */}
                <button
                  type="button"
                  onClick={() => setQuickMode((q) => !q)}
                  aria-pressed={quickMode}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                    quickMode
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  Quick mode {quickMode ? 'on' : 'off'}
                </button>
              </div>

              {/* Lead animated posture preview */}
              {leadExercise && (
                <div className="grid gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-3.5 sm:grid-cols-12 sm:items-center">
                  <div className="sm:col-span-5">
                    <ExerciseFigure
                      exerciseId={leadExercise.id}
                      figureType={leadExercise.figureType}
                      equipment={leadExercise.equipment}
                      compact
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-7 px-1">
                    <p className="text-xs font-medium text-[var(--accent)]">First up</p>
                    <h3 className="text-base font-semibold text-[var(--text)]">{leadExercise.name}</h3>
                    <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                      {leadExercise.setupCues[0]}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-[var(--text-subtle)]">
                      {getProgressionSuggestion(
                        leadExercise.id,
                        effectiveExercises[0].sets,
                        effectiveExercises[0].reps,
                        progression
                      ).hintLine}
                    </p>
                  </div>
                </div>
              )}

              {/* Clean exercise list with progression hints */}
              <div className="divide-y divide-[var(--border)]">
                {effectiveExercises.map((item, idx) => {
                  const ex = EXERCISE_MAP[item.exerciseId];
                  if (!ex) return null;
                  const sug = getProgressionSuggestion(ex.id, item.sets, item.reps, progression);
                  return (
                    <button
                      key={item.uid}
                      type="button"
                      onClick={() => onOpenExercise(ex.id)}
                      className="flex w-full min-h-[64px] items-center justify-between gap-4 py-3.5 text-left transition-colors hover:bg-[var(--surface-2)]/40 px-2 -mx-2 rounded-xl"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span className="mt-0.5 font-mono text-xs tabular-nums text-[var(--text-subtle)] w-5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-sm font-medium text-[var(--text)]">{ex.name}</p>
                          <p className="text-xs text-[var(--text-subtle)]">
                            {MUSCLE_LABELS[ex.primaryMuscle]}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {EQUIPMENT_KIND_LABELS[ex.equipment]}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-0.5">
                        <p className="font-mono text-xs font-medium tabular-nums text-[var(--text)]">
                          {quickMode ? Math.max(2, sug.sets - 1) : sug.sets}×{sug.reps}
                        </p>
                        <p className="text-[11px] tabular-nums text-[var(--text-subtle)] hidden sm:block">
                          {sug.isFirstTime ? 'Starting target' : `Last ${progression[ex.id].lastSets}×${progression[ex.id].lastReps}`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('plan')}
                  className="min-h-[44px] text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)] whitespace-nowrap shrink-0"
                >
                  Edit exercises in Plan
                </button>
                <button
                  type="button"
                  onClick={() => onStartSession(selectedDay, quickMode)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4" />
                  {dayIsDone ? 'Train again' : 'Start workout'}
                </button>
              </div>
            </>
          )}
        </section>

        {/* Secondary Insights Column */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Plan Score Card */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[var(--text-subtle)]">Weekly plan score</p>
                <h3 className="font-display text-lg font-semibold text-[var(--text)]">
                  {score.total >= 85
                    ? 'Well structured'
                    : score.total >= 70
                    ? 'Solid base'
                    : 'Room to tighten'}
                </h3>
              </div>
              <div className="relative flex h-20 w-20 items-center justify-center shrink-0">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 72 72">
                  <circle cx="36" cy="36" r="30" fill="none" stroke="var(--surface-3)" strokeWidth="5.5" />
                  <circle
                    cx="36"
                    cy="36"
                    r="30"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeDasharray={scoreRingCircumference}
                    strokeDashoffset={scoreDashOffset}
                  />
                </svg>
                <span className="absolute font-mono text-lg font-semibold tabular-nums text-[var(--text)]">
                  {score.total}
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              {score.reasons[0]}
            </p>

            {score.actions.length > 0 && (
              <p className="text-xs font-medium text-[var(--accent)]">
                {score.actions.length} quick {score.actions.length === 1 ? 'fix' : 'fixes'} available in Plan
              </p>
            )}

            <button
              type="button"
              onClick={() => onNavigate('plan')}
              className="inline-flex min-h-[42px] w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap"
            >
              Inspect score & muscle map
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Weekly Report Snapshot */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-medium text-[var(--text-subtle)]">This week</p>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                {GOAL_META[profile.goal].short}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] text-[var(--text-subtle)]">Completed</p>
                <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[var(--text)]">
                  {weekCompletedCount}/{weekPlannedCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-subtle)]">Bodyweight</p>
                <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[var(--text)]">
                  {latestWeight ? formatWeight(latestWeight.weightKg, profile.unit) : '—'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex min-h-[42px] w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap"
            >
              Open weekly report
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
