import { DAY_ORDER, DEFAULT_PREFERRED_DAYS, uid } from '../data/constants';
import { EXERCISE_MAP, getAvailableExercises } from '../data/exercises';
import {
  DayKey,
  EquipmentTier,
  MuscleGroup,
  PlanDay,
  PlannedExercise,
  TrainingGoal,
  UserProfile,
  WeeklyPlan,
} from '../types/gyro';

interface DayTemplate {
  label: string;
  slots: MuscleGroup[];
}

function getTemplates(daysPerWeek: number): { splitName: string; templates: DayTemplate[] } {
  switch (daysPerWeek) {
    case 2:
      return {
        splitName: 'Full Body · 2 days',
        templates: [
          { label: 'Full Body A', slots: ['quads', 'chest', 'back', 'hamstrings', 'shoulders', 'core'] },
          { label: 'Full Body B', slots: ['hamstrings', 'back', 'chest', 'quads', 'glutes', 'biceps', 'triceps'] },
        ],
      };
    case 3:
      return {
        splitName: 'Full Body · 3 days',
        templates: [
          { label: 'Full Body A', slots: ['quads', 'chest', 'back', 'shoulders', 'biceps', 'core'] },
          { label: 'Full Body B', slots: ['hamstrings', 'back', 'chest', 'glutes', 'triceps', 'calves'] },
          { label: 'Full Body C', slots: ['quads', 'shoulders', 'back', 'chest', 'hamstrings', 'core'] },
        ],
      };
    case 4:
      return {
        splitName: 'Upper / Lower · 4 days',
        templates: [
          { label: 'Upper A', slots: ['chest', 'back', 'shoulders', 'back', 'biceps', 'triceps'] },
          { label: 'Lower A', slots: ['quads', 'hamstrings', 'glutes', 'quads', 'calves', 'core'] },
          { label: 'Upper B', slots: ['back', 'chest', 'shoulders', 'chest', 'triceps', 'biceps'] },
          { label: 'Lower B', slots: ['hamstrings', 'quads', 'glutes', 'hamstrings', 'calves', 'core'] },
        ],
      };
    case 5:
      return {
        splitName: 'Upper / Lower + PPL · 5 days',
        templates: [
          { label: 'Upper', slots: ['chest', 'back', 'shoulders', 'back', 'biceps', 'triceps'] },
          { label: 'Lower', slots: ['quads', 'hamstrings', 'glutes', 'calves', 'core'] },
          { label: 'Push', slots: ['chest', 'shoulders', 'chest', 'shoulders', 'triceps'] },
          { label: 'Pull', slots: ['back', 'back', 'shoulders', 'biceps', 'core'] },
          { label: 'Legs', slots: ['quads', 'hamstrings', 'glutes', 'quads', 'calves'] },
        ],
      };
    default:
      return {
        splitName: 'Push / Pull / Legs · 6 days',
        templates: [
          { label: 'Push A', slots: ['chest', 'shoulders', 'chest', 'triceps', 'shoulders'] },
          { label: 'Pull A', slots: ['back', 'back', 'biceps', 'shoulders', 'core'] },
          { label: 'Legs A', slots: ['quads', 'hamstrings', 'glutes', 'calves', 'core'] },
          { label: 'Push B', slots: ['shoulders', 'chest', 'chest', 'triceps', 'shoulders'] },
          { label: 'Pull B', slots: ['back', 'back', 'biceps', 'core'] },
          { label: 'Legs B', slots: ['hamstrings', 'quads', 'glutes', 'calves'] },
        ],
      };
  }
}

function getExerciseCountForSession(length: UserProfile['sessionLength']): number {
  if (length === 30) return 3;
  if (length === 45) return 4;
  if (length === 60) return 5;
  return 6;
}

function pickSetsAndReps(
  exerciseId: string,
  goal: TrainingGoal,
  experience: UserProfile['experience'],
  compound: boolean
): { sets: number; reps: number } {
  const ex = EXERCISE_MAP[exerciseId];
  if (!ex) return { sets: 3, reps: 10 };

  let sets = ex.defaultSets;
  let reps = ex.defaultReps;

  if (goal === 'strength' && compound) {
    reps = Math.max(ex.minReps, Math.min(8, ex.defaultReps));
    sets = experience === 'early_intermediate' ? 4 : 3;
  } else if (goal === 'muscle') {
    reps = Math.min(20, Math.max(8, ex.defaultReps));
    sets = experience === 'early_intermediate' ? (compound ? 4 : 3) : 3;
  } else if (goal === 'fat_loss') {
    reps = Math.min(20, Math.max(10, ex.defaultReps + 2));
    sets = 3;
  } else {
    reps = Math.min(20, ex.defaultReps);
    sets = 3;
  }

  return { sets, reps };
}

function pickBestExercise(
  muscle: MuscleGroup,
  tier: EquipmentTier,
  usedToday: Set<string>,
  usedWeek: Map<string, number>,
  preferCompound: boolean
): string | null {
  const pool = getAvailableExercises(tier).filter((ex) => ex.primaryMuscle === muscle);
  if (pool.length === 0) return null;

  const candidates = pool
    .filter((ex) => !usedToday.has(ex.id))
    .sort((a, b) => {
      const freqA = usedWeek.get(a.id) ?? 0;
      const freqB = usedWeek.get(b.id) ?? 0;
      if (freqA !== freqB) return freqA - freqB;
      if (preferCompound && a.compound !== b.compound) return a.compound ? -1 : 1;
      if (!preferCompound && a.compound !== b.compound) return a.compound ? 1 : -1;
      // Prefer primary tier equipment for richness
      const eqRank = (eq: string) =>
        tier === 'full_gym'
          ? { barbell: 0, cable: 1, dumbbell: 2, machine: 3, bodyweight: 4 }[eq] ?? 5
          : tier === 'dumbbells'
          ? { dumbbell: 0, bodyweight: 1, barbell: 2, cable: 3, machine: 4 }[eq] ?? 5
          : { bodyweight: 0, dumbbell: 1, barbell: 2, cable: 3, machine: 4 }[eq] ?? 5;
      return eqRank(a.equipment) - eqRank(b.equipment);
    });

  const pick = candidates[0] ?? pool[0];
  return pick ? pick.id : null;
}

export function normalizePreferredDays(daysPerWeek: number, preferredDays: DayKey[]): DayKey[] {
  const clean = DAY_ORDER.filter((d) => preferredDays.includes(d));
  if (clean.length === daysPerWeek) return clean;
  if (clean.length > daysPerWeek) return clean.slice(0, daysPerWeek);
  const fallback = DEFAULT_PREFERRED_DAYS[daysPerWeek] ?? DAY_ORDER.slice(0, daysPerWeek);
  const merged = [...clean];
  for (const d of fallback) {
    if (!merged.includes(d) && merged.length < daysPerWeek) merged.push(d);
  }
  for (const d of DAY_ORDER) {
    if (!merged.includes(d) && merged.length < daysPerWeek) merged.push(d);
  }
  return DAY_ORDER.filter((d) => merged.includes(d));
}

export function generateWeeklyPlan(profile: UserProfile): WeeklyPlan {
  const daysPerWeek = Math.min(6, Math.max(2, profile.daysPerWeek));
  const activeDays = normalizePreferredDays(daysPerWeek, profile.preferredDays);
  const { splitName, templates } = getTemplates(daysPerWeek);
  const maxExercises = getExerciseCountForSession(profile.sessionLength);
  const usedWeek = new Map<string, number>();

  let templateIdx = 0;

  const days: PlanDay[] = DAY_ORDER.map((day) => {
    if (!activeDays.includes(day)) {
      return {
        day,
        label: 'Rest & recovery',
        isRest: true,
        exercises: [],
      };
    }

    const template = templates[templateIdx % templates.length];
    templateIdx += 1;

    const usedToday = new Set<string>();
    const exercises: PlannedExercise[] = [];
    const targetSlots = template.slots.slice(0, maxExercises);

    targetSlots.forEach((muscle, idx) => {
      const preferCompound = idx < 3;
      const exId = pickBestExercise(muscle, profile.equipment, usedToday, usedWeek, preferCompound);
      if (!exId) return;
      const ex = EXERCISE_MAP[exId];
      if (!ex) return;

      usedToday.add(exId);
      usedWeek.set(exId, (usedWeek.get(exId) ?? 0) + 1);

      const { sets, reps } = pickSetsAndReps(exId, profile.goal, profile.experience, ex.compound);
      exercises.push({
        uid: uid('pl'),
        exerciseId: exId,
        sets,
        reps,
      });
    });

    return {
      day,
      label: template.label,
      isRest: false,
      exercises,
    };
  });

  return {
    splitName,
    days,
    updatedAt: new Date().toISOString(),
  };
}
