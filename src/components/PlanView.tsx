import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRightLeft,
  Minus,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  DAY_LABELS,
  EQUIPMENT_KIND_LABELS,
  MUSCLE_LABELS,
  MUSCLE_ORDER,
  uid,
} from '../data/constants';
import { EXERCISE_MAP, getAvailableExercises } from '../data/exercises';
import {
  DayKey,
  MuscleGroup,
  PlanScoreBreakdown,
  ScoreAction,
  UserProfile,
  WeeklyPlan,
} from '../types/gyro';
import { MuscleMap } from './MuscleMap';

interface PlanViewProps {
  profile: UserProfile;
  plan: WeeklyPlan;
  score: PlanScoreBreakdown;
  onUpdatePlan: (nextPlan: WeeklyPlan) => void;
  onApplyAction: (action: ScoreAction) => void;
  onRebuildPlan: () => void;
  onOpenExercise: (exerciseId: string, onSwap?: (newId: string) => void) => void;
}

export const PlanView: React.FC<PlanViewProps> = ({
  profile,
  plan,
  score,
  onUpdatePlan,
  onApplyAction,
  onRebuildPlan,
  onOpenExercise,
}) => {
  const [expandedDay, setExpandedDay] = useState<DayKey>(
    plan.days.find((d) => !d.isRest)?.day ?? 'mon'
  );
  const [addModalDay, setAddModalDay] = useState<DayKey | null>(null);
  const [addMuscleFilter, setAddMuscleFilter] = useState<MuscleGroup | 'all'>('all');
  const [movingItem, setMovingItem] = useState<{ fromDay: DayKey; uid: string; name: string } | null>(null);

  const availableExercises = useMemo(
    () => getAvailableExercises(profile.equipment),
    [profile.equipment]
  );

  const filteredAddExercises = useMemo(() => {
    if (addMuscleFilter === 'all') return availableExercises;
    return availableExercises.filter((ex) => ex.primaryMuscle === addMuscleFilter);
  }, [availableExercises, addMuscleFilter]);

  const adjustVolume = (day: DayKey, itemUid: string, field: 'sets' | 'reps', delta: number) => {
    const nextDays = plan.days.map((d) => {
      if (d.day !== day) return d;
      return {
        ...d,
        exercises: d.exercises.map((e) => {
          if (e.uid !== itemUid) return e;
          if (field === 'sets') {
            return { ...e, sets: Math.max(1, Math.min(6, e.sets + delta)) };
          }
          return { ...e, reps: Math.max(4, Math.min(20, e.reps + delta)) };
        }),
      };
    });
    onUpdatePlan({ ...plan, days: nextDays, updatedAt: new Date().toISOString() });
  };

  const removeExercise = (day: DayKey, itemUid: string) => {
    const nextDays = plan.days.map((d) => {
      if (d.day !== day) return d;
      const filtered = d.exercises.filter((e) => e.uid !== itemUid);
      return {
        ...d,
        exercises: filtered,
        isRest: filtered.length === 0,
        label: filtered.length === 0 ? 'Rest & recovery' : d.label,
      };
    });
    onUpdatePlan({ ...plan, days: nextDays, updatedAt: new Date().toISOString() });
  };

  const swapExercise = (day: DayKey, itemUid: string, newExerciseId: string) => {
    const nextDays = plan.days.map((d) => {
      if (d.day !== day) return d;
      return {
        ...d,
        exercises: d.exercises.map((e) =>
          e.uid === itemUid ? { ...e, exerciseId: newExerciseId } : e
        ),
      };
    });
    onUpdatePlan({ ...plan, days: nextDays, updatedAt: new Date().toISOString() });
  };

  const addExerciseToDay = (day: DayKey, exerciseId: string) => {
    const ex = EXERCISE_MAP[exerciseId];
    if (!ex) return;
    const nextDays = plan.days.map((d) => {
      if (d.day !== day) return d;
      return {
        ...d,
        isRest: false,
        label: d.label === 'Rest & recovery' ? 'Custom session' : d.label,
        exercises: [
          ...d.exercises,
          {
            uid: uid('pl'),
            exerciseId,
            sets: ex.defaultSets,
            reps: ex.defaultReps,
          },
        ],
      };
    });
    onUpdatePlan({ ...plan, days: nextDays, updatedAt: new Date().toISOString() });
    setAddModalDay(null);
    setExpandedDay(day);
  };

  const moveExerciseToDay = (fromDay: DayKey, itemUid: string, toDay: DayKey) => {
    if (fromDay === toDay) {
      setMovingItem(null);
      return;
    }
    const source = plan.days.find((d) => d.day === fromDay);
    const targetItem = source?.exercises.find((e) => e.uid === itemUid);
    if (!targetItem) return;

    const nextDays = plan.days.map((d) => {
      if (d.day === fromDay) {
        const remaining = d.exercises.filter((e) => e.uid !== itemUid);
        return {
          ...d,
          exercises: remaining,
          isRest: remaining.length === 0,
          label: remaining.length === 0 ? 'Rest & recovery' : d.label,
        };
      }
      if (d.day === toDay) {
        return {
          ...d,
          isRest: false,
          label: d.label === 'Rest & recovery' ? 'Moved session' : d.label,
          exercises: [...d.exercises, targetItem],
        };
      }
      return d;
    });
    onUpdatePlan({ ...plan, days: nextDays, updatedAt: new Date().toISOString() });
    setMovingItem(null);
    setExpandedDay(toDay);
  };

  const subScores = [
    { label: 'Coverage', value: score.coverage },
    { label: 'Balance', value: score.balance },
    { label: 'Recovery', value: score.recovery },
    { label: 'Volume fit', value: score.volumeFit },
    { label: 'Goal fit', value: score.goalFit },
  ];

  const ringCirc = 2 * Math.PI * 36;
  const ringOffset = ringCirc * (1 - score.total / 100);

  return (
    <div className="space-y-8 animate-gyro-enter">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            Weekly plan
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            {plan.splitName}
            <span className="mx-1.5" aria-hidden="true">·</span>
            Swap, add, move, or remove exercises — your score updates live.
          </p>
        </div>
        <button
          type="button"
          onClick={onRebuildPlan}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Rebuild plan
        </button>
      </section>

      {/* Score breakdown + One-tap fixes */}
      <section className="grid gap-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center lg:col-span-7">
          <div className="relative flex h-24 w-24 items-center justify-center shrink-0">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88">
              <circle cx="44" cy="44" r="36" fill="none" stroke="var(--surface-3)" strokeWidth="6" />
              <circle
                cx="44"
                cy="44"
                r="36"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="absolute text-center">
              <span className="block font-mono text-2xl font-semibold tabular-nums text-[var(--text)]">
                {score.total}
              </span>
              <span className="block text-[10px] text-[var(--text-subtle)]">/ 100</span>
            </div>
          </div>

          <div className="flex-1 space-y-3 min-w-0">
            <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3">
              {subScores.map((s) => (
                <div key={s.label} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-[var(--text-muted)]">{s.label}</span>
                    <span className="font-mono tabular-nums text-[var(--text)]">{s.value}/20</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${(s.value / 20) * 100}%`, backgroundColor: 'var(--accent)' }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <ul className="space-y-1 pt-1">
              {score.reasons.map((r, i) => (
                <li key={i} className="text-xs leading-relaxed text-[var(--text-muted)]">
                  · {r}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Actionable one-tap fixes */}
        <div className="flex flex-col justify-between gap-3 border-t border-[var(--border)] pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <p className="text-xs font-semibold text-[var(--text)]">
            One-tap fixes
          </p>
          {score.actions.length === 0 ? (
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              No major gaps flagged right now. Your weekly coverage, balance, and recovery look well tuned.
            </p>
          ) : (
            <div className="space-y-2.5">
              {score.actions.map((action) => (
                <div
                  key={action.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-medium text-[var(--text)]">
                      {action.title}
                    </p>
                    <p className="text-[11px] leading-snug text-[var(--text-subtle)]">
                      {action.reason}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyAction(action)}
                    className="min-h-[38px] rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 capitalize"
                  >
                    {action.type}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main split: Days editor + Weekly Muscle Map */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-3 lg:col-span-7">
          {plan.days.map((day) => {
            const isExpanded = expandedDay === day.day;
            return (
              <section
                key={day.day}
                className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedDay(isExpanded ? day.day : day.day)}
                  className="flex w-full min-h-[60px] items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[var(--surface-2)]/40"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-xs font-medium text-[var(--text-subtle)] w-8 shrink-0">
                      {DAY_LABELS[day.day].short}
                    </span>
                    <span className="truncate text-sm font-semibold text-[var(--text)]">
                      {day.label}
                    </span>
                  </div>
                  <span className="text-xs tabular-nums text-[var(--text-subtle)] whitespace-nowrap shrink-0">
                    {day.isRest ? 'Rest' : `${day.exercises.length} exercises`}
                  </span>
                </button>

                {isExpanded && (
                  <div className="border-t border-[var(--border)] px-5 pb-4 pt-2 space-y-2">
                    {day.exercises.length === 0 ? (
                      <div className="flex items-center justify-between gap-3 py-3">
                        <p className="text-xs text-[var(--text-muted)]">
                          Scheduled recovery day.
                        </p>
                        <button
                          type="button"
                          onClick={() => setAddModalDay(day.day)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add exercise
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="divide-y divide-[var(--border)]">
                          {day.exercises.map((item) => {
                            const ex = EXERCISE_MAP[item.exerciseId];
                            if (!ex) return null;
                            return (
                              <div key={item.uid} className="py-3 space-y-2.5">
                                <div className="flex items-start justify-between gap-3">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenExercise(ex.id, (newId) =>
                                        swapExercise(day.day, item.uid, newId)
                                      )
                                    }
                                    className="min-w-0 text-left hover:opacity-80"
                                  >
                                    <p className="text-sm font-medium text-[var(--text)]">
                                      {ex.name}
                                    </p>
                                    <p className="text-xs text-[var(--text-subtle)]">
                                      {MUSCLE_LABELS[ex.primaryMuscle]}
                                      <span className="mx-1.5" aria-hidden="true">·</span>
                                      {EQUIPMENT_KIND_LABELS[ex.equipment]}
                                    </p>
                                  </button>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onOpenExercise(ex.id, (newId) =>
                                          swapExercise(day.day, item.uid, newId)
                                        )
                                      }
                                      aria-label={`Swap ${ex.name}`}
                                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                                    >
                                      <ArrowLeftRight className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setMovingItem({
                                          fromDay: day.day,
                                          uid: item.uid,
                                          name: ex.name,
                                        })
                                      }
                                      aria-label={`Move ${ex.name}`}
                                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                                    >
                                      <ArrowRightLeft className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeExercise(day.day, item.uid)}
                                      aria-label={`Remove ${ex.name}`}
                                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Compact Sets / Reps steppers */}
                                <div className="flex flex-wrap items-center gap-4 text-xs">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[var(--text-subtle)]">Sets</span>
                                    <button
                                      type="button"
                                      onClick={() => adjustVolume(day.day, item.uid, 'sets', -1)}
                                      aria-label="Decrease sets"
                                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--border-strong)]"
                                    >
                                      <Minus className="h-3 w-3" />
                                    </button>
                                    <span className="w-5 text-center font-mono tabular-nums text-[var(--text)]">
                                      {item.sets}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => adjustVolume(day.day, item.uid, 'sets', 1)}
                                      aria-label="Increase sets"
                                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--border-strong)]"
                                    >
                                      <Plus className="h-3 w-3" />
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className="text-[var(--text-subtle)]">Reps</span>
                                    <button
                                      type="button"
                                      onClick={() => adjustVolume(day.day, item.uid, 'reps', -1)}
                                      aria-label="Decrease reps"
                                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--border-strong)]"
                                    >
                                      <Minus className="h-3 w-3" />
                                    </button>
                                    <span className="w-6 text-center font-mono tabular-nums text-[var(--text)]">
                                      {item.reps}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => adjustVolume(day.day, item.uid, 'reps', 1)}
                                      aria-label="Increase reps"
                                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--border-strong)]"
                                    >
                                      <Plus className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => setAddModalDay(day.day)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] px-3.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text)] whitespace-nowrap"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add exercise to {DAY_LABELS[day.day].short}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Muscle Map Card */}
        <aside className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:col-span-5 lg:sticky lg:top-20">
          <MuscleMap volume={score.muscleVolume} title="Planned muscle volume" />
        </aside>
      </div>

      {/* Add Exercise Picker Modal */}
      {addModalDay && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setAddModalDay(null)}
        >
          <div
            className="flex max-h-[85dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-3xl animate-gyro-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-[var(--text)]">
                Add to {DAY_LABELS[addModalDay].full}
              </h3>
              <button
                type="button"
                onClick={() => setAddModalDay(null)}
                aria-label="Close"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--border)] px-6 py-3">
              <button
                type="button"
                onClick={() => setAddMuscleFilter('all')}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
                  addMuscleFilter === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--surface-2)] text-[var(--text-muted)]'
                }`}
              >
                All
              </button>
              {MUSCLE_ORDER.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAddMuscleFilter(m)}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
                    addMuscleFilter === m
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-muted)]'
                  }`}
                >
                  {MUSCLE_LABELS[m]}
                </button>
              ))}
            </div>
            <div className="overflow-y-auto px-6 py-2 divide-y divide-[var(--border)]">
              {filteredAddExercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => addExerciseToDay(addModalDay, ex.id)}
                  className="flex w-full min-h-[58px] items-center justify-between gap-3 py-3 text-left transition-colors hover:opacity-80"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--text)]">{ex.name}</p>
                    <p className="text-xs text-[var(--text-subtle)]">
                      {MUSCLE_LABELS[ex.primaryMuscle]}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {EQUIPMENT_KIND_LABELS[ex.equipment]}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">{ex.defaultSets}×{ex.defaultReps}</span>
                    </p>
                  </div>
                  <Plus className="h-4 w-4 text-[var(--accent)] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Move Exercise Day Picker Modal */}
      {movingItem && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setMovingItem(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl sm:rounded-3xl space-y-4 animate-gyro-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[var(--text)]">
                  Move {movingItem.name}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Choose which day should hold this movement.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMovingItem(null)}
                aria-label="Close"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {plan.days.map((d) => {
                const current = d.day === movingItem.fromDay;
                return (
                  <button
                    key={d.day}
                    type="button"
                    disabled={current}
                    onClick={() => moveExerciseToDay(movingItem.fromDay, movingItem.uid, d.day)}
                    className={`flex min-h-[46px] items-center justify-between rounded-xl border px-4 text-left text-sm transition-colors ${
                      current
                        ? 'border-[var(--border)] bg-[var(--surface-2)]/40 text-[var(--text-subtle)] cursor-default'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]'
                    }`}
                  >
                    <span className="font-medium">
                      {DAY_LABELS[d.day].full}
                    </span>
                    <span className="text-xs text-[var(--text-subtle)]">
                      {current ? 'Current day' : d.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
