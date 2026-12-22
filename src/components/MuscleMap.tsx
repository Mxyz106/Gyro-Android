import React from 'react';
import { MUSCLE_LABELS, MUSCLE_ORDER } from '../data/constants';
import { MuscleGroup } from '../types/gyro';

interface MuscleMapProps {
  volume: Record<MuscleGroup, number>;
  compareVolume?: Record<MuscleGroup, number>;
  targetMin?: number;
  targetMax?: number;
  title?: string;
}

function intensityOpacity(sets: number): number {
  if (sets <= 0) return 0.08;
  if (sets < 6) return 0.3;
  if (sets < 10) return 0.55;
  if (sets <= 20) return 0.88;
  return 1;
}

export const MuscleMap: React.FC<MuscleMapProps> = ({
  volume,
  compareVolume,
  targetMin = 10,
  targetMax = 20,
  title = 'Weekly muscle map',
}) => {
  const maxBar = 24;

  const getFill = (m: MuscleGroup) => {
    const v = volume[m] ?? 0;
    return v <= 0 ? 'var(--surface-3)' : 'var(--accent)';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold tracking-tight text-[var(--text)]">{title}</h3>
        <span className="text-xs text-[var(--text-subtle)] tabular-nums">
          Target band {targetMin}–{targetMax} sets / week
        </span>
      </div>

      {/* Front & back minimalist anatomical intensity map */}
      <div className="grid grid-cols-2 gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4">
        <div className="flex flex-col items-center">
          <svg viewBox="0 0 120 200" className="h-44 w-auto" role="img" aria-label="Front body muscle coverage">
            {/* Head */}
            <circle cx="60" cy="20" r="11" fill="var(--surface-3)" />
            {/* Shoulders */}
            <ellipse cx="38" cy="46" rx="10" ry="7" fill={getFill('shoulders')} fillOpacity={intensityOpacity(volume.shoulders)} />
            <ellipse cx="82" cy="46" rx="10" ry="7" fill={getFill('shoulders')} fillOpacity={intensityOpacity(volume.shoulders)} />
            {/* Chest */}
            <rect x="43" y="39" width="16" height="17" rx="5" fill={getFill('chest')} fillOpacity={intensityOpacity(volume.chest)} />
            <rect x="61" y="39" width="16" height="17" rx="5" fill={getFill('chest')} fillOpacity={intensityOpacity(volume.chest)} />
            {/* Core */}
            <rect x="47" y="59" width="26" height="34" rx="6" fill={getFill('core')} fillOpacity={intensityOpacity(volume.core)} />
            {/* Biceps */}
            <rect x="27" y="53" width="10" height="26" rx="5" fill={getFill('biceps')} fillOpacity={intensityOpacity(volume.biceps)} />
            <rect x="83" y="53" width="10" height="26" rx="5" fill={getFill('biceps')} fillOpacity={intensityOpacity(volume.biceps)} />
            {/* Forearms */}
            <rect x="23" y="81" width="8" height="24" rx="4" fill="var(--surface-3)" />
            <rect x="89" y="81" width="8" height="24" rx="4" fill="var(--surface-3)" />
            {/* Quads */}
            <rect x="42" y="98" width="16" height="44" rx="7" fill={getFill('quads')} fillOpacity={intensityOpacity(volume.quads)} />
            <rect x="62" y="98" width="16" height="44" rx="7" fill={getFill('quads')} fillOpacity={intensityOpacity(volume.quads)} />
            {/* Lower legs */}
            <rect x="44" y="146" width="12" height="36" rx="5" fill={getFill('calves')} fillOpacity={intensityOpacity(volume.calves) * 0.7} />
            <rect x="64" y="146" width="12" height="36" rx="5" fill={getFill('calves')} fillOpacity={intensityOpacity(volume.calves) * 0.7} />
          </svg>
          <span className="mt-1 text-xs text-[var(--text-subtle)]">Front</span>
        </div>

        <div className="flex flex-col items-center">
          <svg viewBox="0 0 120 200" className="h-44 w-auto" role="img" aria-label="Back body muscle coverage">
            <circle cx="60" cy="20" r="11" fill="var(--surface-3)" />
            {/* Rear shoulders */}
            <ellipse cx="38" cy="46" rx="10" ry="7" fill={getFill('shoulders')} fillOpacity={intensityOpacity(volume.shoulders)} />
            <ellipse cx="82" cy="46" rx="10" ry="7" fill={getFill('shoulders')} fillOpacity={intensityOpacity(volume.shoulders)} />
            {/* Back */}
            <path d="M43 39 Q60 35 77 39 L73 84 Q60 88 47 84 Z" fill={getFill('back')} fillOpacity={intensityOpacity(volume.back)} />
            {/* Triceps */}
            <rect x="27" y="53" width="10" height="26" rx="5" fill={getFill('triceps')} fillOpacity={intensityOpacity(volume.triceps)} />
            <rect x="83" y="53" width="10" height="26" rx="5" fill={getFill('triceps')} fillOpacity={intensityOpacity(volume.triceps)} />
            {/* Forearms */}
            <rect x="23" y="81" width="8" height="24" rx="4" fill="var(--surface-3)" />
            <rect x="89" y="81" width="8" height="24" rx="4" fill="var(--surface-3)" />
            {/* Glutes */}
            <ellipse cx="51" cy="95" rx="11" ry="10" fill={getFill('glutes')} fillOpacity={intensityOpacity(volume.glutes)} />
            <ellipse cx="69" cy="95" rx="11" ry="10" fill={getFill('glutes')} fillOpacity={intensityOpacity(volume.glutes)} />
            {/* Hamstrings */}
            <rect x="42" y="108" width="15" height="34" rx="7" fill={getFill('hamstrings')} fillOpacity={intensityOpacity(volume.hamstrings)} />
            <rect x="63" y="108" width="15" height="34" rx="7" fill={getFill('hamstrings')} fillOpacity={intensityOpacity(volume.hamstrings)} />
            {/* Calves */}
            <rect x="43" y="146" width="13" height="36" rx="6" fill={getFill('calves')} fillOpacity={intensityOpacity(volume.calves)} />
            <rect x="64" y="146" width="13" height="36" rx="6" fill={getFill('calves')} fillOpacity={intensityOpacity(volume.calves)} />
          </svg>
          <span className="mt-1 text-xs text-[var(--text-subtle)]">Back</span>
        </div>
      </div>

      {/* Horizontal bars vs 10–20 set target zone */}
      <div className="space-y-3">
        {MUSCLE_ORDER.map((m) => {
          const val = volume[m] ?? 0;
          const planned = compareVolume?.[m];
          const pct = Math.min(100, (val / maxBar) * 100);
          const plannedPct = planned !== undefined ? Math.min(100, (planned / maxBar) * 100) : null;
          const bandLeft = (targetMin / maxBar) * 100;
          const bandWidth = ((targetMax - targetMin) / maxBar) * 100;

          const statusText =
            val > targetMax
              ? 'High'
              : val >= targetMin
              ? 'In range'
              : val >= targetMin * 0.6
              ? 'Light'
              : 'Low';

          return (
            <div key={m} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--text)]">{MUSCLE_LABELS[m]}</span>
                <span className="font-mono tabular-nums text-[var(--text-muted)]">
                  {val}
                  {planned !== undefined ? ` / ${planned}` : ''} sets
                  <span className="mx-1.5 text-[var(--text-subtle)]">·</span>
                  <span
                    className={
                      val > targetMax
                        ? 'text-[var(--warn)]'
                        : val >= targetMin
                        ? 'text-[var(--ok)]'
                        : 'text-[var(--text-subtle)]'
                    }
                  >
                    {statusText}
                  </span>
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                {/* 10–20 set target window highlight */}
                <div
                  className="absolute inset-y-0 border-x border-[var(--border-strong)] bg-[var(--surface-3)]/80"
                  style={{ left: `${bandLeft}%`, width: `${bandWidth}%` }}
                  aria-hidden="true"
                />
                {/* Planned reference bar if comparing */}
                {plannedPct !== null && plannedPct > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-[var(--text-subtle)]/25"
                    style={{ width: `${plannedPct}%` }}
                  />
                )}
                {/* Actual / planned volume bar */}
                <div
                  className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: val > targetMax ? 'var(--warn)' : 'var(--accent)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
