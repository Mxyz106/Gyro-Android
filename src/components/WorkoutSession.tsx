import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  FastForward,
  Plus,
  Timer,
  X,
} from 'lucide-react';
import {
  EQUIPMENT_KIND_LABELS,
  MUSCLE_LABELS,
  formatDuration,
} from '../data/constants';
import { EXERCISE_MAP } from '../data/exercises';
import {
  ActiveSession,
  EquipmentTier,
  ProgressionEntry,
} from '../types/gyro';
import { getProgressionSuggestion } from '../utils/progression';
import { playRestChime } from '../utils/storage';
import { ExerciseFigure } from './ExerciseFigure';

interface WorkoutSessionProps {
  session: ActiveSession;
  equipmentTier: EquipmentTier;
  progression: Record<string, ProgressionEntry>;
  restSound: boolean;
  onUpdateSession: (next: ActiveSession) => void;
  onExitPause: () => void;
  onDiscard: () => void;
  onFinish: (durationMinutes: number) => void;
  onOpenExerciseSwap: (exerciseId: string, onSwap: (newId: string) => void) => void;
}

export const WorkoutSession: React.FC<WorkoutSessionProps> = ({
  session,
  progression,
  restSound,
  onUpdateSession,
  onExitPause,
  onDiscard,
  onFinish,
  onOpenExerciseSwap,
}) => {
  const [now, setNow] = useState(Date.now());
  const [showTips, setShowTips] = useState<'setup' | 'tips' | 'avoid'>('setup');
  const [showSummary, setShowSummary] = useState(false);
  const chimePlayedRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const remainingRest = session.restTimerEndAt
    ? Math.max(0, Math.ceil((session.restTimerEndAt - now) / 1000))
    : 0;

  useEffect(() => {
    if (
      session.restTimerEndAt &&
      remainingRest === 0 &&
      chimePlayedRef.current !== session.restTimerEndAt
    ) {
      chimePlayedRef.current = session.restTimerEndAt;
      if (restSound) playRestChime();
    }
  }, [remainingRest, session.restTimerEndAt, restSound]);

  const elapsedSeconds = Math.max(
    0,
    Math.floor((now - new Date(session.startedAt).getTime()) / 1000)
  );

  const selectedItem =
    session.exercises.find((e) => e.uid === session.selectedUid) ??
    session.exercises.find((e) => !session.completedUids.includes(e.uid)) ??
    session.exercises[0];

  const activeEx = selectedItem ? EXERCISE_MAP[selectedItem.exerciseId] : null;
  const isCompletedSelected = selectedItem
    ? session.completedUids.includes(selectedItem.uid)
    : false;

  const nextIncomplete = useMemo(() => {
    if (!selectedItem) return null;
    const afterCurrent = session.exercises.filter(
      (e) => e.uid !== selectedItem.uid && !session.completedUids.includes(e.uid)
    );
    return afterCurrent[0] ?? null;
  }, [session.exercises, session.completedUids, selectedItem]);

  const nextEx = nextIncomplete ? EXERCISE_MAP[nextIncomplete.exerciseId] : null;
  const allDone =
    session.exercises.length > 0 &&
    session.completedUids.length >= session.exercises.length;

  const toggleComplete = (itemUid: string) => {
    const isDone = session.completedUids.includes(itemUid);
    if (isDone) {
      onUpdateSession({
        ...session,
        completedUids: session.completedUids.filter((id) => id !== itemUid),
        selectedUid: itemUid,
      });
      return;
    }

    const updatedDone = [...session.completedUids, itemUid];
    const nextPending = session.exercises.find((e) => !updatedDone.includes(e.uid));
    const doneEx = EXERCISE_MAP[session.exercises.find((e) => e.uid === itemUid)?.exerciseId ?? ''];
    const defaultRest = doneEx?.restSeconds ?? 90;

    onUpdateSession({
      ...session,
      completedUids: updatedDone,
      selectedUid: nextPending ? nextPending.uid : itemUid,
      restTimerEndAt: nextPending ? Date.now() + defaultRest * 1000 : null,
      restDuration: defaultRest,
    });
  };

  const startRest = (seconds?: number) => {
    const dur = seconds ?? activeEx?.restSeconds ?? 90;
    chimePlayedRef.current = null;
    onUpdateSession({
      ...session,
      restDuration: dur,
      restTimerEndAt: Date.now() + dur * 1000,
    });
  };

  const addRest30 = () => {
    const base = session.restTimerEndAt && session.restTimerEndAt > Date.now()
      ? session.restTimerEndAt
      : Date.now();
    onUpdateSession({
      ...session,
      restDuration: Math.max(session.restDuration, remainingRest + 30),
      restTimerEndAt: base + 30_000,
    });
  };

  const skipRest = () => {
    onUpdateSession({
      ...session,
      restTimerEndAt: null,
    });
  };

  const swapSessionExercise = (itemUid: string, newExerciseId: string) => {
    onUpdateSession({
      ...session,
      exercises: session.exercises.map((e) =>
        e.uid === itemUid ? { ...e, exerciseId: newExerciseId } : e
      ),
    });
  };

  if (showSummary) {
    const durationMin = Math.max(1, Math.round(elapsedSeconds / 60));
    const musclesHit = Array.from(
      new Set(
        session.exercises
          .filter((e) => session.completedUids.includes(e.uid))
          .map((e) => EXERCISE_MAP[e.exerciseId]?.primaryMuscle)
          .filter(Boolean)
          .map((m) => MUSCLE_LABELS[m!])
      )
    );

    return (
      <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] flex flex-col justify-center px-6 py-10">
        <div className="mx-auto w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 space-y-6 animate-gyro-enter">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--ok)]">Session complete</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--text)]">
              {session.dayLabel}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              Progressions have been updated automatically so next week starts one clean step ahead.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 border-y border-[var(--border)] py-5">
            <div>
              <p className="text-[11px] text-[var(--text-subtle)]">Completed</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text)]">
                {session.completedUids.length}/{session.exercises.length}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--text-subtle)]">Duration</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text)]">
                {durationMin} min
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--text-subtle)]">Mode</p>
              <p className="mt-1 text-base font-semibold text-[var(--text)]">
                {session.quickMode ? 'Quick' : 'Full'}
              </p>
            </div>
          </div>

          {musclesHit.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-[var(--text-subtle)]">Muscles trained</p>
              <p className="text-sm text-[var(--text)]">{musclesHit.join(' · ')}</p>
            </div>
          )}

          <button
            type="button"
            onClick={() => onFinish(durationMin)}
            className="min-h-[48px] w-full rounded-xl bg-[var(--accent)] text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
          >
            Save & return to Today
          </button>
        </div>
      </div>
    );
  }

  const timerProgress =
    session.restDuration > 0
      ? Math.max(0, Math.min(1, remainingRest / session.restDuration))
      : 0;
  const timerCirc = 2 * Math.PI * 22;

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] pb-24">
      {/* Compact Session Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={onExitPause}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Pause
          </button>

          <div className="min-w-0 text-center">
            <p className="truncate text-sm font-semibold text-[var(--text)]">{session.dayLabel}</p>
            <p className="font-mono text-[11px] tabular-nums text-[var(--text-subtle)]">
              {session.completedUids.length}/{session.exercises.length} done · {formatDuration(elapsedSeconds)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowSummary(true)}
            className="min-h-[44px] text-sm font-semibold text-[var(--accent)] transition-opacity hover:opacity-80 whitespace-nowrap shrink-0"
          >
            Finish
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left: Active Exercise + Form Guidance */}
        <section className="space-y-5 lg:col-span-7">
          {selectedItem && activeEx && (
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-medium text-[var(--accent)]">
                    {isCompletedSelected ? 'Completed' : 'Next up'}
                  </p>
                  <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)]">
                    {activeEx.name}
                  </h1>
                  <p className="text-xs text-[var(--text-subtle)]">
                    {MUSCLE_LABELS[activeEx.primaryMuscle]}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {EQUIPMENT_KIND_LABELS[activeEx.equipment]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenExerciseSwap(activeEx.id, (newId) =>
                      swapSessionExercise(selectedItem.uid, newId)
                    )
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] whitespace-nowrap shrink-0"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Swap
                </button>
              </div>

              {/* Progression hint line */}
              {(() => {
                const sug = getProgressionSuggestion(
                  activeEx.id,
                  selectedItem.sets,
                  selectedItem.reps,
                  progression
                );
                const dispSets = session.quickMode ? Math.max(2, sug.sets - 1) : sug.sets;
                return (
                  <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-4 py-3">
                    <span className="font-mono text-lg font-semibold tabular-nums text-[var(--text)]">
                      {dispSets}×{sug.reps}
                    </span>
                    <span className="text-xs tabular-nums text-[var(--text-muted)]">
                      {sug.hintLine}
                    </span>
                  </div>
                );
              })()}

              {/* Large Animated Posture Figure */}
              <ExerciseFigure
                exerciseId={activeEx.id}
                figureType={activeEx.figureType}
                equipment={activeEx.equipment}
                showControls
              />

              {/* Form cue selector */}
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-2)] p-1">
                  {[
                    { id: 'setup', label: 'Setup' },
                    { id: 'tips', label: 'Execution' },
                    { id: 'avoid', label: 'Avoid' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setShowTips(t.id as 'setup' | 'tips' | 'avoid')}
                      className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                        showTips === t.id
                          ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                          : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <ul className="space-y-2">
                  {(showTips === 'setup'
                    ? activeEx.setupCues
                    : showTips === 'tips'
                    ? activeEx.executionTips
                    : activeEx.commonMistakes
                  ).map((line, i) => (
                    <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      <span className="font-mono text-xs tabular-nums text-[var(--accent)] mt-0.5 shrink-0">
                        {i + 1}.
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Primary Done CTA + optional Rest Timer trigger */}
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => toggleComplete(selectedItem.uid)}
                  className={`flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-all whitespace-nowrap ${
                    isCompletedSelected
                      ? 'border border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text)]'
                      : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  {isCompletedSelected ? 'Undo completed' : 'Mark done & advance'}
                </button>
                <button
                  type="button"
                  onClick={() => startRest(activeEx.restSeconds)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] whitespace-nowrap shrink-0"
                >
                  <Timer className="h-4 w-4" />
                  Rest {activeEx.restSeconds}s
                </button>
              </div>
            </div>
          )}

          {/* Complete prompt when all exercises checked off */}
          {allDone && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--ok)]/30 bg-[var(--ok-soft)] p-5">
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">Every exercise done</p>
                <p className="text-xs text-[var(--text-muted)]">Wrap up to log this week’s muscle coverage.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSummary(true)}
                className="min-h-[44px] rounded-xl bg-[var(--ok)] px-5 text-sm font-semibold text-white whitespace-nowrap shrink-0"
              >
                Finish workout
              </button>
            </div>
          )}
        </section>

        {/* Right: Rest Timer + Next preview + Exercise Queue */}
        <aside className="space-y-5 lg:col-span-5">
          {/* Rest Timer Panel */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="relative flex h-14 w-14 items-center justify-center shrink-0">
                  <svg className="h-14 w-14 -rotate-90" viewBox="0 0 52 52">
                    <circle cx="26" cy="26" r="22" fill="none" stroke="var(--surface-3)" strokeWidth="4" />
                    <circle
                      cx="26"
                      cy="26"
                      r="22"
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={timerCirc}
                      strokeDashoffset={timerCirc * (1 - timerProgress)}
                    />
                  </svg>
                  <span className="absolute font-mono text-xs font-semibold tabular-nums text-[var(--text)]">
                    {session.restTimerEndAt && remainingRest > 0 ? formatDuration(remainingRest) : '0:00'}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-medium text-[var(--text-subtle)]">Rest timer (optional)</p>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {session.restTimerEndAt && remainingRest > 0
                      ? 'Recover steadily'
                      : session.restTimerEndAt
                      ? 'Ready for next set'
                      : 'Tap to start'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addRest30}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                30s
              </button>
              {session.restTimerEndAt && remainingRest > 0 ? (
                <button
                  type="button"
                  onClick={skipRest}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] whitespace-nowrap"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  Skip rest
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => startRest(activeEx?.restSeconds ?? 90)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)] hover:opacity-85 whitespace-nowrap"
                >
                  <Timer className="h-3.5 w-3.5" />
                  Start {activeEx?.restSeconds ?? 90}s
                </button>
              )}
            </div>

            {/* Preview of next movement */}
            {nextEx && nextIncomplete && (
              <div className="border-t border-[var(--border)] pt-4 space-y-2.5">
                <p className="text-[11px] font-medium text-[var(--text-subtle)]">Coming up next</p>
                <div className="flex items-center gap-3">
                  <div className="w-24 shrink-0">
                    <ExerciseFigure
                      exerciseId={nextEx.id}
                      figureType={nextEx.figureType}
                      equipment={nextEx.equipment}
                      compact
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-[var(--text)]">{nextEx.name}</p>
                    <p className="font-mono text-xs tabular-nums text-[var(--text-subtle)]">
                      {session.quickMode ? Math.max(2, nextIncomplete.sets - 1) : nextIncomplete.sets}×{nextIncomplete.reps}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {MUSCLE_LABELS[nextEx.primaryMuscle]}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Checklist Queue */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-[var(--text)]">Session queue</h2>
              <button
                type="button"
                onClick={onDiscard}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--text-subtle)] hover:text-[var(--danger)]"
              >
                <X className="h-3 w-3" />
                Discard
              </button>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {session.exercises.map((item) => {
                const ex = EXERCISE_MAP[item.exerciseId];
                if (!ex) return null;
                const done = session.completedUids.includes(item.uid);
                const selected = selectedItem?.uid === item.uid;
                const sug = getProgressionSuggestion(ex.id, item.sets, item.reps, progression);
                return (
                  <div
                    key={item.uid}
                    className={`flex items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-xl transition-colors ${
                      selected ? 'bg-[var(--surface-2)]/70' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateSession({ ...session, selectedUid: item.uid })}
                      className="flex-1 min-w-0 text-left"
                    >
                      <p
                        className={`truncate text-sm font-medium ${
                          done ? 'text-[var(--text-subtle)] line-through' : 'text-[var(--text)]'
                        }`}
                      >
                        {ex.name}
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-[var(--text-subtle)]">
                        {session.quickMode ? Math.max(2, sug.sets - 1) : sug.sets}×{sug.reps}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleComplete(item.uid)}
                      aria-label={done ? `Undo ${ex.name}` : `Mark ${ex.name} done`}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors shrink-0 ${
                        done
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-strong)] bg-[var(--surface)] text-transparent hover:border-[var(--accent)]'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
