import React, { useState } from 'react';
import { ArrowUpRight, Check, Moon, RefreshCw, Sun, Trash2 } from 'lucide-react';
import {
  ACCENT_THEMES,
  DEFAULT_PREFERRED_DAYS,
  EQUIPMENT_TIER_LABELS,
  EXPERIENCE_LABELS,
  GOAL_META,
} from '../data/constants';
import {
  AccentThemeId,
  ColorMode,
  EquipmentTier,
  ExperienceLevel,
  SessionLength,
  ThemeSettings,
  TrainingGoal,
  UserProfile,
  WeightUnit,
} from '../types/gyro';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  profile: UserProfile;
  theme: ThemeSettings;
  onUpdateTheme: (next: ThemeSettings) => void;
  onUpdateProfileAndRebuild: (next: UserProfile) => void;
  onRerunOnboarding: () => void;
  onResetAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  theme,
  onUpdateTheme,
  onUpdateProfileAndRebuild,
  onRerunOnboarding,
  onResetAllData,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const setMode = (mode: ColorMode) => onUpdateTheme({ ...theme, mode });
  const setAccent = (accent: AccentThemeId) => onUpdateTheme({ ...theme, accent });

  const updateProfileField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    const next: UserProfile = { ...profile, [key]: value };
    if (key === 'daysPerWeek') {
      const count = value as number;
      next.preferredDays = DEFAULT_PREFERRED_DAYS[count] ?? profile.preferredDays;
    }
    onUpdateProfileAndRebuild(next);
  };

  return (
    <div className="space-y-8 animate-gyro-enter">
      <section className="space-y-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
          Settings
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Calm defaults, eight accent themes, and everything stored privately on this device.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Appearance: 8 Accent Themes × Dark / Light */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-6 lg:col-span-6">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">Appearance</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Every accent theme is calibrated for both dark and light modes.
            </p>
          </div>

          <div className="space-y-2.5">
            <span className="text-xs font-medium text-[var(--text-subtle)]">Mode</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('dark')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-all ${
                  theme.mode === 'dark'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                    : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <Moon className="h-4 w-4" />
                Dark
              </button>
              <button
                type="button"
                onClick={() => setMode('light')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-all ${
                  theme.mode === 'light'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                    : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <Sun className="h-4 w-4" />
                Light
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="text-xs font-medium text-[var(--text-subtle)]">Accent theme</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ACCENT_THEMES.map((opt) => {
                const active = theme.accent === opt.id;
                const swatch = theme.mode === 'dark' ? opt.darkSwatch : opt.lightSwatch;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAccent(opt.id)}
                    className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3 text-xs font-medium transition-all ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: swatch }}
                      />
                      <span className="truncate">{opt.name}</span>
                    </span>
                    {active && <Check className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
            <div>
              <p className="text-sm font-medium text-[var(--text)]">Rest timer chime</p>
              <p className="text-xs text-[var(--text-subtle)]">
                Soft local tone when rest ends.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateTheme({ ...theme, restSound: !theme.restSound })}
              aria-pressed={theme.restSound}
              className={`min-h-[38px] rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                theme.restSound
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]'
              }`}
            >
              {theme.restSound ? 'On' : 'Off'}
            </button>
          </div>
        </section>

        {/* Training Profile */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5 lg:col-span-6">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">Training profile</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Updating any option below regenerates a matched weekly plan immediately.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-subtle)]">Goal</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['muscle', 'strength', 'fat_loss', 'general'] as TrainingGoal[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => updateProfileField('goal', g)}
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      profile.goal === g
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--text-muted)]'
                    }`}
                  >
                    {GOAL_META[g].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-subtle)]">Experience</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['beginner', 'early_intermediate'] as ExperienceLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => updateProfileField('experience', lvl)}
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      profile.experience === lvl
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--text-muted)]'
                    }`}
                  >
                    {EXPERIENCE_LABELS[lvl].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-subtle)]">Equipment</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['full_gym', 'dumbbells', 'bodyweight'] as EquipmentTier[]).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => updateProfileField('equipment', tier)}
                    className={`min-h-[40px] rounded-xl border px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      profile.equipment === tier
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--text-muted)]'
                    }`}
                  >
                    {EQUIPMENT_TIER_LABELS[tier].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-subtle)]">Days / week</label>
                <div className="grid grid-cols-5 gap-1">
                  {[2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateProfileField('daysPerWeek', n)}
                      className={`min-h-[38px] rounded-lg border text-xs font-semibold tabular-nums ${
                        profile.daysPerWeek === n
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--text-muted)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-subtle)]">Session length</label>
                <div className="grid grid-cols-4 gap-1">
                  {([30, 45, 60, 75] as SessionLength[]).map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => updateProfileField('sessionLength', len)}
                      className={`min-h-[38px] rounded-lg border text-xs font-medium tabular-nums ${
                        profile.sessionLength === len
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                          : 'border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--text-muted)]'
                      }`}
                    >
                      {len}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-xs font-medium text-[var(--text-subtle)]">Bodyweight units</span>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-2)] p-1">
                {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUpdateProfileAndRebuild({ ...profile, unit: u })}
                    className={`min-h-[32px] rounded-lg px-4 text-xs font-medium ${
                      profile.unit === u
                        ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Android / Mobile App Install */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-[var(--text)]">Android &amp; app install</h2>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--text-muted)]">
            Run Gyro full-screen with offline exercise guidance and local workout saving.
          </p>
        </div>
        <PWAInstallButton variant="panel" />
      </section>

      {/* Local-first privacy & data management */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-[var(--text)]">Device-only data</h2>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--text-muted)]">
            Everything in Gyro is stored locally in your browser storage. No account, no cloud sync, no feed, and no analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRerunOnboarding}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Re-run setup
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Erase local data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[42px] rounded-xl bg-[var(--danger)] px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0"
              >
                Confirm erase
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[42px] rounded-xl px-3 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        <p className="border-t border-[var(--border)] pt-4 text-xs text-[var(--text-subtle)]">
          Gyro’s guidance is educational and is not medical advice.
        </p>
      </section>

      {/* About */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-semibold text-[var(--text)]">About Gyro</h2>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--text-muted)]">
            Your coach. In your pocket. A local-first training week planner with animated form guidance and goal-aware progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-muted)]">
          <span>
            Created by <span className="font-medium text-[var(--text)]">@mxyz106</span>
          </span>
          <span aria-hidden="true" className="text-[var(--text-subtle)]">
            ·
          </span>
          <span>
            Built with <span className="font-medium text-[var(--text)]">Gemini</span> in Google AI Studio
          </span>
          <span aria-hidden="true" className="text-[var(--text-subtle)]">
            ·
          </span>
          <span>Exercise animations via ExerciseGymGifsDB</span>
        </div>

        <div className="space-y-2.5">
          <span className="text-xs font-medium text-[var(--text-subtle)]">Follow @mxyz106</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { name: 'YouTube', href: 'https://youtube.com/@mxyz106' },
              { name: 'Instagram', href: 'https://instagram.com/mxyz106' },
              { name: 'Telegram', href: 'https://t.me/mxyz106' },
              { name: 'GitHub', href: 'https://github.com/mxyz106' },
            ].map((link) => (
              <a
                key={link.name}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3.5 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] whitespace-nowrap shrink-0"
              >
                <span className="truncate">{link.name}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-subtle)] transition-colors group-hover:text-[var(--accent)] shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
