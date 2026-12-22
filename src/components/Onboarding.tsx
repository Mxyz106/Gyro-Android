import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import {
  DAY_LABELS,
  DAY_ORDER,
  DEFAULT_PREFERRED_DAYS,
  EQUIPMENT_TIER_LABELS,
  EXPERIENCE_LABELS,
  GOAL_META,
} from '../data/constants';
import {
  DayKey,
  EquipmentTier,
  ExperienceLevel,
  SessionLength,
  TrainingGoal,
  UserProfile,
  WeightUnit,
} from '../types/gyro';
import { normalizePreferredDays } from '../utils/planEngine';

interface OnboardingProps {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile, startingWeightInput: string) => void;
}

const SESSION_LENGTHS: SessionLength[] = [30, 45, 60, 75];
const DAY_COUNTS = [2, 3, 4, 5, 6];

export const Onboarding: React.FC<OnboardingProps> = ({ initialProfile, onComplete }) => {
  const [step, setStep] = useState(0);
  const [experience, setExperience] = useState<ExperienceLevel>(initialProfile.experience);
  const [goal, setGoal] = useState<TrainingGoal>(initialProfile.goal);
  const [daysPerWeek, setDaysPerWeek] = useState<number>(initialProfile.daysPerWeek);
  const [preferredDays, setPreferredDays] = useState<DayKey[]>(initialProfile.preferredDays);
  const [sessionLength, setSessionLength] = useState<SessionLength>(initialProfile.sessionLength);
  const [equipment, setEquipment] = useState<EquipmentTier>(initialProfile.equipment);
  const [unit, setUnit] = useState<WeightUnit>(initialProfile.unit);
  const [startingWeight, setStartingWeight] = useState('');

  const handleDaysCountChange = (count: number) => {
    setDaysPerWeek(count);
    setPreferredDays(DEFAULT_PREFERRED_DAYS[count] ?? DAY_ORDER.slice(0, count));
  };

  const togglePreferredDay = (day: DayKey) => {
    if (preferredDays.includes(day)) {
      if (preferredDays.length <= 1) return;
      setPreferredDays(preferredDays.filter((d) => d !== day));
    } else if (preferredDays.length < daysPerWeek) {
      setPreferredDays(DAY_ORDER.filter((d) => [...preferredDays, day].includes(d)));
    } else {
      // Swap out the earliest day to keep count aligned cleanly
      const updated = [...preferredDays.slice(1), day];
      setPreferredDays(DAY_ORDER.filter((d) => updated.includes(d)));
    }
  };

  const finish = (overrideDefault = false) => {
    if (overrideDefault) {
      onComplete(
        {
          ...initialProfile,
          onboarded: true,
        },
        ''
      );
      return;
    }

    onComplete(
      {
        experience,
        goal,
        daysPerWeek,
        preferredDays: normalizePreferredDays(daysPerWeek, preferredDays),
        sessionLength,
        equipment,
        unit,
        onboarded: true,
      },
      startingWeight.trim()
    );
  };

  const totalSteps = 4;

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* Minimal top strip */}
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-6 py-5">
        <span className="font-display text-xl font-bold tracking-tight text-[var(--text)] whitespace-nowrap shrink-0">
          Gyro
        </span>
        <span className="text-xs font-medium text-[var(--text-subtle)] tabular-nums">
          Step {step + 1} of {totalSteps}
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-8">
        {/* Progress bar */}
        <div className="mb-8 flex gap-1.5" aria-hidden="true">
          {Array.from({ length: totalSteps }).map((_, idx) => (
            <div
              key={idx}
              className="h-1 flex-1 rounded-full transition-colors duration-200"
              style={{
                backgroundColor: idx <= step ? 'var(--accent)' : 'var(--surface-3)',
              }}
            />
          ))}
        </div>

        <div key={step} className="animate-gyro-enter space-y-8">
          {step === 0 && (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[var(--accent)]">
                  Your coach. In your pocket.
                </p>
                <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">
                  How long have you been lifting?
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
                  Gyro builds a clear Monday-to-Sunday plan stored entirely on your device — no account, no cloud, no noise.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {(['beginner', 'early_intermediate'] as ExperienceLevel[]).map((lvl) => {
                  const active = experience === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setExperience(lvl)}
                      className={`flex min-h-[112px] flex-col items-start justify-between rounded-2xl border p-5 text-left transition-all ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-base font-semibold text-[var(--text)]">
                          {EXPERIENCE_LABELS[lvl].label}
                        </span>
                        {active && <Check className="h-4 w-4 text-[var(--accent)] shrink-0" />}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                        {EXPERIENCE_LABELS[lvl].desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">
                  What is your main goal right now?
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
                  This tunes your weekly rep ranges and how Gyro interprets your bodyweight trend each week.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {(['muscle', 'strength', 'fat_loss', 'general'] as TrainingGoal[]).map((g) => {
                  const active = goal === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGoal(g)}
                      className={`flex min-h-[104px] flex-col items-start justify-between rounded-2xl border p-5 text-left transition-all ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-base font-semibold text-[var(--text)]">
                          {GOAL_META[g].label}
                        </span>
                        {active && <Check className="h-4 w-4 text-[var(--accent)] shrink-0" />}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                        {GOAL_META[g].desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-7">
              <div className="space-y-2.5">
                <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">
                  Set your weekly rhythm
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
                  Pick how many days you want to train and how long each session should feel.
                </p>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-medium text-[var(--text)]">Days per week</label>
                <div className="grid grid-cols-5 gap-2">
                  {DAY_COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleDaysCountChange(n)}
                      className={`min-h-[48px] rounded-xl border text-sm font-semibold tabular-nums transition-all ${
                        daysPerWeek === n
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <label className="text-sm font-medium text-[var(--text)]">Preferred training days</label>
                  <span className="text-xs text-[var(--text-subtle)] tabular-nums">
                    {preferredDays.length} selected
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {DAY_ORDER.map((day) => {
                    const active = preferredDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => togglePreferredDay(day)}
                        className={`min-h-[44px] rounded-xl border text-xs font-medium transition-all whitespace-nowrap ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-subtle)] hover:text-[var(--text)]'
                        }`}
                      >
                        {DAY_LABELS[day].short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-medium text-[var(--text)]">Session length</label>
                <div className="grid grid-cols-4 gap-2">
                  {SESSION_LENGTHS.map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setSessionLength(len)}
                      className={`min-h-[48px] rounded-xl border text-sm font-medium tabular-nums transition-all whitespace-nowrap ${
                        sessionLength === len
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {len} min
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-7">
              <div className="space-y-2.5">
                <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">
                  What equipment do you have?
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
                  Gyro only builds your plan with exercises you can actually perform.
                </p>
              </div>

              <div className="space-y-2.5">
                {(['full_gym', 'dumbbells', 'bodyweight'] as EquipmentTier[]).map((tier) => {
                  const active = equipment === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setEquipment(tier)}
                      className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--text)]">
                          {EQUIPMENT_TIER_LABELS[tier].label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {EQUIPMENT_TIER_LABELS[tier].desc}
                        </p>
                      </div>
                      {active && <Check className="h-4 w-4 text-[var(--accent)] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="gyro-start-weight" className="text-sm font-medium text-[var(--text)]">
                    Starting bodyweight <span className="font-normal text-[var(--text-subtle)]">(optional)</span>
                  </label>
                  <input
                    id="gyro-start-weight"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="30"
                    max="300"
                    value={startingWeight}
                    onChange={(e) => setStartingWeight(e.target.value)}
                    placeholder={unit === 'kg' ? 'e.g. 74.5' : 'e.g. 164.0'}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm tabular-nums text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[var(--text)]">Preferred units</label>
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-2)] p-1">
                    {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUnit(u)}
                        className={`min-h-[36px] rounded-lg text-sm font-medium transition-colors ${
                          unit === u
                            ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation footer */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6">
          <div className="flex items-center gap-4">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)] whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={() => finish(true)}
                className="min-h-[44px] px-1 text-xs font-medium text-[var(--text-subtle)] transition-colors hover:text-[var(--text)] whitespace-nowrap shrink-0"
              >
                Skip with defaults
              </button>
            )}
          </div>

          {step < totalSteps - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => finish(false)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              Build my week
              <Check className="h-4 w-4" />
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
