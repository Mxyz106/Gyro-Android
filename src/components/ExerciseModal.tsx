import React, { useState } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import { EQUIPMENT_KIND_LABELS, MUSCLE_LABELS } from '../data/constants';
import { EXERCISE_MAP, getSubstitutes } from '../data/exercises';
import { EquipmentTier } from '../types/gyro';
import { ExerciseFigure } from './ExerciseFigure';

interface ExerciseModalProps {
  exerciseId: string | null;
  equipmentTier: EquipmentTier;
  onClose: () => void;
  onSelectExercise?: (exerciseId: string) => void;
  onSwapWith?: (newExerciseId: string) => void;
  swapLabel?: string;
}

export const ExerciseModal: React.FC<ExerciseModalProps> = ({
  exerciseId,
  equipmentTier,
  onClose,
  onSelectExercise,
  onSwapWith,
  swapLabel = 'Swap in',
}) => {
  const [tab, setTab] = useState<'form' | 'mistakes' | 'subs'>('form');
  if (!exerciseId) return null;

  const ex = EXERCISE_MAP[exerciseId];
  if (!ex) return null;

  const substitutes = getSubstitutes(ex.id, equipmentTier);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gyro-exercise-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-3xl animate-gyro-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[var(--border-strong)] sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
          <div className="min-w-0 space-y-1">
            <h2
              id="gyro-exercise-modal-title"
              className="font-display text-xl font-semibold tracking-tight text-[var(--text)]"
            >
              {ex.name}
            </h2>
            <p className="text-xs text-[var(--text-subtle)]">
              {MUSCLE_LABELS[ex.primaryMuscle]}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {EQUIPMENT_KIND_LABELS[ex.equipment]}
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">
                {ex.defaultSets}×{ex.defaultReps} · {ex.restSeconds}s rest
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close exercise guide"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)] shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-5">
          <ExerciseFigure exerciseId={ex.id} figureType={ex.figureType} equipment={ex.equipment} showControls />

          {/* Clean segmented tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-2)] p-1">
            {[
              { id: 'form', label: 'Setup & form' },
              { id: 'mistakes', label: 'Avoid' },
              { id: 'subs', label: `Substitutes (${substitutes.length})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as 'form' | 'mistakes' | 'subs')}
                className={`min-h-[38px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'form' && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[var(--text)]">Setup cues</h3>
                <ul className="space-y-2">
                  {ex.setupCues.map((cue, idx) => (
                    <li key={idx} className="flex gap-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      <span className="font-mono text-xs tabular-nums text-[var(--accent)] mt-0.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <span>{cue}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[var(--text)]">Execution tips</h3>
                <ul className="space-y-2">
                  {ex.executionTips.map((tip, idx) => (
                    <li key={idx} className="flex gap-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      <span className="font-mono text-xs tabular-nums text-[var(--accent)] mt-0.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'mistakes' && (
            <ul className="space-y-3">
              {ex.commonMistakes.map((mistake, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-4 py-3 text-sm leading-relaxed text-[var(--text-muted)]"
                >
                  {mistake}
                </li>
              ))}
            </ul>
          )}

          {tab === 'subs' && (
            <div className="divide-y divide-[var(--border)]">
              {substitutes.length === 0 ? (
                <p className="py-4 text-sm text-[var(--text-muted)]">
                  No additional substitutes match your current equipment tier.
                </p>
              ) : (
                substitutes.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectExercise) onSelectExercise(sub.id);
                        setTab('form');
                      }}
                      className="min-w-0 text-left hover:opacity-80"
                    >
                      <p className="truncate text-sm font-medium text-[var(--text)]">{sub.name}</p>
                      <p className="text-xs text-[var(--text-subtle)]">
                        {MUSCLE_LABELS[sub.primaryMuscle]}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {EQUIPMENT_KIND_LABELS[sub.equipment]}
                      </p>
                    </button>
                    {onSwapWith && (
                      <button
                        type="button"
                        onClick={() => {
                          onSwapWith(sub.id);
                          onClose();
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap shrink-0"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                        {swapLabel}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
