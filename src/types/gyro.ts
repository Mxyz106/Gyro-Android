export type ExperienceLevel = 'beginner' | 'early_intermediate';

export type TrainingGoal = 'muscle' | 'strength' | 'fat_loss' | 'general';

export type EquipmentTier = 'full_gym' | 'dumbbells' | 'bodyweight';

export type EquipmentKind = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'bodyweight';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'biceps'
  | 'triceps'
  | 'calves'
  | 'core';

export type MovementPattern =
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'isolation'
  | 'core';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type AccentThemeId =
  | 'glacial'
  | 'sage'
  | 'amber'
  | 'cobalt'
  | 'coral'
  | 'violet'
  | 'copper'
  | 'titanium';

export type ColorMode = 'dark' | 'light';

export type WeightUnit = 'kg' | 'lb';

export type SessionLength = 30 | 45 | 60 | 75;

export type FigureType =
  | 'bench_press'
  | 'incline_press'
  | 'pushup'
  | 'dip'
  | 'chest_fly'
  | 'row'
  | 'cable_row'
  | 'pulldown'
  | 'pullup'
  | 'face_pull'
  | 'overhead_press'
  | 'lateral_raise'
  | 'rear_delt_fly'
  | 'squat'
  | 'goblet_squat'
  | 'leg_press'
  | 'leg_extension'
  | 'rdl'
  | 'leg_curl'
  | 'hip_thrust'
  | 'lunge'
  | 'calf_raise'
  | 'curl'
  | 'hammer_curl'
  | 'triceps_pushdown'
  | 'overhead_triceps'
  | 'plank'
  | 'leg_raise'
  | 'crunch';

export interface Exercise {
  id: string;
  name: string;
  equipment: EquipmentKind;
  availableIn: EquipmentTier[];
  primaryMuscle: MuscleGroup;
  secondaryMuscles: Partial<Record<MuscleGroup, number>>;
  pattern: MovementPattern;
  compound: boolean;
  defaultSets: number;
  defaultReps: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  setupCues: string[];
  executionTips: string[];
  commonMistakes: string[];
  substitutes: string[];
  figureType: FigureType;
}

export interface PlannedExercise {
  uid: string;
  exerciseId: string;
  sets: number;
  reps: number;
}

export interface PlanDay {
  day: DayKey;
  label: string;
  isRest: boolean;
  exercises: PlannedExercise[];
}

export interface WeeklyPlan {
  splitName: string;
  days: PlanDay[];
  updatedAt: string;
}

export interface UserProfile {
  experience: ExperienceLevel;
  goal: TrainingGoal;
  daysPerWeek: number;
  preferredDays: DayKey[];
  sessionLength: SessionLength;
  equipment: EquipmentTier;
  unit: WeightUnit;
  onboarded: boolean;
}

export interface ThemeSettings {
  mode: ColorMode;
  accent: AccentThemeId;
  restSound: boolean;
}

export interface ProgressionEntry {
  lastSets: number;
  lastReps: number;
  completedCount: number;
  lastDate: string;
}

export interface ActiveSession {
  id: string;
  day: DayKey;
  dayLabel: string;
  startedAt: string;
  quickMode: boolean;
  exercises: PlannedExercise[];
  completedUids: string[];
  selectedUid: string | null;
  restTimerEndAt: number | null;
  restDuration: number;
}

export interface CompletedWorkoutLog {
  id: string;
  weekKey: string;
  day: DayKey;
  dayLabel: string;
  completedAt: string;
  durationMinutes: number;
  quickMode: boolean;
  exercises: Array<{
    exerciseId: string;
    sets: number;
    reps: number;
  }>;
}

export interface BodyweightEntry {
  weekKey: string;
  weightKg: number;
  recordedAt: string;
}

export interface GyroStore {
  profile: UserProfile;
  theme: ThemeSettings;
  plan: WeeklyPlan | null;
  progression: Record<string, ProgressionEntry>;
  activeSession: ActiveSession | null;
  logs: CompletedWorkoutLog[];
  bodyweights: BodyweightEntry[];
}

export interface ScoreAction {
  id: string;
  type: 'add' | 'move' | 'remove';
  title: string;
  reason: string;
  impact: string;
  day: DayKey;
  targetDay?: DayKey;
  exerciseId?: string;
  exerciseUid?: string;
  sets?: number;
  reps?: number;
}

export interface PlanScoreBreakdown {
  total: number;
  coverage: number;
  balance: number;
  recovery: number;
  volumeFit: number;
  goalFit: number;
  muscleVolume: Record<MuscleGroup, number>;
  reasons: string[];
  actions: ScoreAction[];
}

export type AppView = 'today' | 'plan' | 'exercises' | 'report' | 'settings';
