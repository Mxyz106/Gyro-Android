import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  GOAL_META,
  displayToKg,
  formatWeekLabel,
  formatWeight,
  getWeekKey,
  kgToDisplay,
} from '../data/constants';
import {
  BodyweightEntry,
  CompletedWorkoutLog,
  UserProfile,
  WeeklyPlan,
} from '../types/gyro';
import { buildWeeklyReport } from '../utils/reportEngine';
import { MuscleMap } from './MuscleMap';

interface ReportViewProps {
  profile: UserProfile;
  plan: WeeklyPlan;
  logs: CompletedWorkoutLog[];
  bodyweights: BodyweightEntry[];
  onSaveBodyweight: (weekKey: string, weightKg: number) => void;
}

export const ReportView: React.FC<ReportViewProps> = ({
  profile,
  plan,
  logs,
  bodyweights,
  onSaveBodyweight,
}) => {
  const currentWeek = useMemo(() => getWeekKey(), []);
  const currentEntry = bodyweights.find((b) => b.weekKey === currentWeek) ?? null;

  const [weightInput, setWeightInput] = useState(
    currentEntry ? String(kgToDisplay(currentEntry.weightKg, profile.unit)) : ''
  );
  const [savedFeedback, setSavedFeedback] = useState(false);

  const report = useMemo(
    () => buildWeeklyReport(currentWeek, profile, plan, logs, bodyweights),
    [currentWeek, profile, plan, logs, bodyweights]
  );

  const handleSubmitWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(weightInput);
    if (!Number.isFinite(num) || num < 20 || num > 400) return;
    onSaveBodyweight(currentWeek, displayToKg(num, profile.unit));
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const sortedWeights = useMemo(
    () => [...bodyweights].sort((a, b) => a.weekKey.localeCompare(b.weekKey)),
    [bodyweights]
  );

  const weekLogs = useMemo(
    () => logs.filter((l) => l.weekKey === currentWeek).sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [logs, currentWeek]
  );

  const renderTrendChart = () => {
    if (sortedWeights.length < 2) {
      return (
        <div className="flex h-36 items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/40 px-6 text-center">
          <p className="text-xs text-[var(--text-muted)]">
            Once you log two weekly entries, your calm bodyweight trend line appears here.
          </p>
        </div>
      );
    }

    const values = sortedWeights.map((w) => kgToDisplay(w.weightKg, profile.unit));
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const pad = Math.max(0.8, (maxVal - minVal) * 0.25);
    const lo = minVal - pad;
    const hi = maxVal + pad;

    const width = 460;
    const height = 140;
    const padX = 28;
    const padY = 20;

    const pts = values.map((v, i) => {
      const x = padX + (i / (values.length - 1)) * (width - padX * 2);
      const y = height - padY - ((v - lo) / (hi - lo)) * (height - padY * 2);
      return { x, y, v, weekKey: sortedWeights[i].weekKey };
    });

    const polyline = pts.map((p) => `${p.x},${p.y}`).join(' ');

    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-36 w-full" role="img" aria-label="Weekly bodyweight trend chart">
          <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="var(--border)" strokeWidth="1" />
          <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke="var(--border)" strokeWidth="1" strokeDasharray="3 3" />
          <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="var(--border)" strokeWidth="1" />
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
          {pts.map((p) => (
            <g key={p.weekKey}>
              <circle cx={p.x} cy={p.y} r="4" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.5" />
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                fontSize="10"
                fill="var(--text-muted)"
                className="font-mono"
              >
                {p.v.toFixed(1)}
              </text>
            </g>
          ))}
        </svg>
        <div className="mt-1 flex justify-between px-4 text-[10px] font-mono tabular-nums text-[var(--text-subtle)]">
          <span>{formatWeekLabel(sortedWeights[0].weekKey)}</span>
          <span>{formatWeekLabel(sortedWeights[sortedWeights.length - 1].weekKey)}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-gyro-enter">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            Weekly report
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            {formatWeekLabel(currentWeek)}
            <span className="mx-1.5" aria-hidden="true">·</span>
            Goal context: {GOAL_META[profile.goal].label}
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--text-subtle)]">
          {report.sessionsCompleted} / {report.sessionsPlanned} workouts logged
        </span>
      </section>

      {/* Top Split: Bodyweight Context + Recommendations */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Bodyweight check-in card */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">
              Bodyweight trend
            </h2>
            <span className="text-xs text-[var(--text-subtle)]">
              One calm entry per week
            </span>
          </div>

          {/* Goal-aware interpretation banner */}
          <div
            className={`rounded-2xl border p-4 space-y-1 ${
              report.weightVerdict.tone === 'positive'
                ? 'border-[var(--ok)]/30 bg-[var(--ok-soft)]'
                : report.weightVerdict.tone === 'caution'
                ? 'border-[var(--warn)]/30 bg-[var(--warn-soft)]'
                : 'border-[var(--border)] bg-[var(--surface-2)]/50'
            }`}
          >
            <p className="text-sm font-semibold text-[var(--text)]">
              {report.weightVerdict.headline}
            </p>
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              {report.weightVerdict.detail}
            </p>
          </div>

          <form onSubmit={handleSubmitWeight} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[160px] space-y-1.5">
              <label htmlFor="gyro-weekly-weight" className="text-xs font-medium text-[var(--text-muted)]">
                This week’s weight ({profile.unit})
              </label>
              <input
                id="gyro-weekly-weight"
                type="number"
                inputMode="decimal"
                step="0.1"
                min="20"
                max="400"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder={profile.unit === 'kg' ? '74.5' : '164.0'}
                className="min-h-[44px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3.5 font-mono text-sm tabular-nums text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              {savedFeedback ? (
                <>
                  <Check className="h-4 w-4" />
                  Saved
                </>
              ) : currentEntry ? (
                'Update entry'
              ) : (
                'Log weight'
              )}
            </button>
          </form>

          {renderTrendChart()}

          {sortedWeights.length > 0 && (
            <div className="divide-y divide-[var(--border)] pt-1">
              {[...sortedWeights].reverse().slice(0, 5).map((entry) => (
                <div key={entry.weekKey} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="text-[var(--text-muted)]">{formatWeekLabel(entry.weekKey)}</span>
                  <span className="font-mono font-medium tabular-nums text-[var(--text)]">
                    {formatWeight(entry.weightKg, profile.unit)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Next-week Recommendations & Sessions List */}
        <aside className="space-y-5 lg:col-span-5">
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">
              For next week
            </h2>
            <ol className="space-y-3">
              {report.recommendations.map((rec, i) => (
                <li key={i} className="flex gap-3 text-sm leading-relaxed text-[var(--text-muted)]">
                  <span className="font-mono text-xs tabular-nums text-[var(--accent)] mt-0.5 shrink-0">
                    0{i + 1}
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                Completed sessions
              </h2>
              <span className="font-mono text-xs tabular-nums text-[var(--text-subtle)]">
                {weekLogs.length}
              </span>
            </div>
            {weekLogs.length === 0 ? (
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                No workouts finished yet this week. Only completed exercises count toward your muscle coverage map below.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {weekLogs.map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div>
                      <p className="font-medium text-[var(--text)]">{l.dayLabel}</p>
                      <p className="text-[var(--text-subtle)]">
                        {l.exercises.length} exercises
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {l.quickMode ? 'Quick mode' : 'Full session'}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-[var(--text-muted)]">
                      {l.durationMinutes} min
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Actual completed muscle coverage vs planned */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <MuscleMap
          volume={report.completedVolume}
          compareVolume={report.plannedVolume}
          title="Completed vs planned muscle volume"
        />
        <p className="mt-4 text-xs text-[var(--text-subtle)]">
          Counts only exercises you checked off and saved in a finished workout this week. Shaded background bars reflect your planned target.
        </p>
      </section>
    </div>
  );
};
