import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  EQUIPMENT_KIND_LABELS,
  EQUIPMENT_TIER_LABELS,
  MUSCLE_LABELS,
  MUSCLE_ORDER,
} from '../data/constants';
import { getAvailableExercises } from '../data/exercises';
import { EquipmentTier, MuscleGroup } from '../types/gyro';
import { ExerciseFigure } from './ExerciseFigure';

interface ExercisesViewProps {
  equipmentTier: EquipmentTier;
  onOpenExercise: (exerciseId: string) => void;
}

export const ExercisesView: React.FC<ExercisesViewProps> = ({
  equipmentTier,
  onOpenExercise,
}) => {
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all');

  const available = useMemo(() => getAvailableExercises(equipmentTier), [equipmentTier]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return available.filter((ex) => {
      if (muscle !== 'all' && ex.primaryMuscle !== muscle) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        MUSCLE_LABELS[ex.primaryMuscle].toLowerCase().includes(q) ||
        EQUIPMENT_KIND_LABELS[ex.equipment].toLowerCase().includes(q)
      );
    });
  }, [available, muscle, query]);

  return (
    <div className="space-y-6 animate-gyro-enter">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            Form library
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Showing {available.length} movements matched to {EQUIPMENT_TIER_LABELS[equipmentTier].label.toLowerCase()}.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exercise or muscle"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </section>

      {/* Muscle filter buttons */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setMuscle('all')}
          className={`min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            muscle === 'all'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          All muscles
        </button>
        {MUSCLE_ORDER.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMuscle(m)}
            className={`min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              muscle === m
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            {MUSCLE_LABELS[m]}
          </button>
        ))}
      </div>

      {/* Grid of curated movements with animated posture thumbnails */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-sm font-medium text-[var(--text)]">No matching movements</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Try clearing your search or switching muscle group.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => onOpenExercise(ex.id)}
              className="group flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left transition-all hover:border-[var(--accent-line)]"
            >
              <ExerciseFigure
                exerciseId={ex.id}
                figureType={ex.figureType}
                equipment={ex.equipment}
                compact
              />
              <div className="mt-3.5 space-y-1 px-1">
                <h2 className="text-sm font-semibold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                  {ex.name}
                </h2>
                <p className="text-xs text-[var(--text-subtle)]">
                  {MUSCLE_LABELS[ex.primaryMuscle]}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {EQUIPMENT_KIND_LABELS[ex.equipment]}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="tabular-nums">{ex.defaultSets}×{ex.defaultReps}</span>
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
