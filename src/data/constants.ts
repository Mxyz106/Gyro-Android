import {
  AccentThemeId,
  DayKey,
  EquipmentKind,
  EquipmentTier,
  ExperienceLevel,
  MuscleGroup,
  TrainingGoal,
  WeightUnit,
} from '../types/gyro';

export const DAY_ORDER: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const DAY_LABELS: Record<DayKey, { short: string; full: string }> = {
  mon: { short: 'Mon', full: 'Monday' },
  tue: { short: 'Tue', full: 'Tuesday' },
  wed: { short: 'Wed', full: 'Wednesday' },
  thu: { short: 'Thu', full: 'Thursday' },
  fri: { short: 'Fri', full: 'Friday' },
  sat: { short: 'Sat', full: 'Saturday' },
  sun: { short: 'Sun', full: 'Sunday' },
};

export const MUSCLE_ORDER: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'glutes',
  'biceps',
  'triceps',
  'calves',
  'core',
];

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  biceps: 'Biceps',
  triceps: 'Triceps',
  calves: 'Calves',
  core: 'Core',
};

export const EQUIPMENT_TIER_LABELS: Record<EquipmentTier, { label: string; desc: string }> = {
  full_gym: {
    label: 'Full gym',
    desc: 'Barbells, dumbbells, cables, machines and bodyweight.',
  },
  dumbbells: {
    label: 'Dumbbells',
    desc: 'Adjustable or fixed dumbbells plus bodyweight movements.',
  },
  bodyweight: {
    label: 'Bodyweight',
    desc: 'Minimal space, no machines or free weights required.',
  },
};

export const EQUIPMENT_KIND_LABELS: Record<EquipmentKind, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  cable: 'Cable',
  machine: 'Machine',
  bodyweight: 'Bodyweight',
};

export const GOAL_META: Record<TrainingGoal, { label: string; short: string; desc: string }> = {
  muscle: {
    label: 'Build muscle',
    short: 'Hypertrophy',
    desc: 'Moderate reps and steady weekly volume across every muscle group.',
  },
  strength: {
    label: 'Build strength',
    short: 'Strength',
    desc: 'Compound lifts anchored slightly lower in reps with fuller rest.',
  },
  fat_loss: {
    label: 'Lose fat',
    short: 'Lean out',
    desc: 'Preserve muscle mass while keeping sessions crisp and repeatable.',
  },
  general: {
    label: 'General fitness',
    short: 'Balanced',
    desc: 'Well-rounded strength, posture, and weekly consistency.',
  },
};

export const EXPERIENCE_LABELS: Record<ExperienceLevel, { label: string; desc: string }> = {
  beginner: {
    label: 'Beginner',
    desc: 'Under a year of consistent lifting. Focus on crisp patterns and steady habit.',
  },
  early_intermediate: {
    label: 'Early intermediate',
    desc: 'Around 1–2 years training. Ready for slightly higher weekly volume.',
  },
};

export interface AccentThemeOption {
  id: AccentThemeId;
  name: string;
  darkSwatch: string;
  lightSwatch: string;
}

export const ACCENT_THEMES: AccentThemeOption[] = [
  { id: 'glacial', name: 'Glacial', darkSwatch: '#38bdf8', lightSwatch: '#0284c7' },
  { id: 'sage', name: 'Sage', darkSwatch: '#34d399', lightSwatch: '#059669' },
  { id: 'amber', name: 'Amber', darkSwatch: '#fbbf24', lightSwatch: '#c27803' },
  { id: 'cobalt', name: 'Cobalt', darkSwatch: '#60a5fa', lightSwatch: '#2563eb' },
  { id: 'coral', name: 'Coral', darkSwatch: '#fb7185', lightSwatch: '#e11d48' },
  { id: 'violet', name: 'Violet', darkSwatch: '#a78bfa', lightSwatch: '#7c3aed' },
  { id: 'copper', name: 'Copper', darkSwatch: '#fb923c', lightSwatch: '#ea580c' },
  { id: 'titanium', name: 'Titanium', darkSwatch: '#e2e8f0', lightSwatch: '#1e293b' },
];

export const DEFAULT_PREFERRED_DAYS: Record<number, DayKey[]> = {
  2: ['mon', 'thu'],
  3: ['mon', 'wed', 'fri'],
  4: ['mon', 'tue', 'thu', 'fri'],
  5: ['mon', 'tue', 'wed', 'fri', 'sat'],
  6: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
};

export function getTodayDayKey(): DayKey {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const map: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[jsDay];
}

export function getWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function formatWeekLabel(weekKey: string): string {
  const parts = weekKey.split('-W');
  if (parts.length !== 2) return weekKey;
  return `Week ${Number(parts[1])}, ${parts[0]}`;
}

export function kgToDisplay(kg: number, unit: WeightUnit): number {
  const val = unit === 'lb' ? kg * 2.20462 : kg;
  return Math.round(val * 10) / 10;
}

export function displayToKg(value: number, unit: WeightUnit): number {
  return unit === 'lb' ? value / 2.20462 : value;
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  return `${kgToDisplay(kg, unit).toFixed(1)} ${unit}`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export function uid(prefix = 'ex'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}
