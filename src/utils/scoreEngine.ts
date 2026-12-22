import { DAY_LABELS, DAY_ORDER, MUSCLE_LABELS, MUSCLE_ORDER, uid } from '../data/constants';
import { EXERCISE_MAP, getAvailableExercises } from '../data/exercises';
import {
  DayKey,
  MuscleGroup,
  PlanScoreBreakdown,
  ScoreAction,
  UserProfile,
  WeeklyPlan,
} from '../types/gyro';

export function computeMuscleVolume(plan: WeeklyPlan): Record<MuscleGroup, number> {
  const volume = Object.fromEntries(MUSCLE_ORDER.map((m) => [m, 0])) as Record<MuscleGroup, number>;

  for (const day of plan.days) {
    if (day.isRest) continue;
    for (const item of day.exercises) {
      const ex = EXERCISE_MAP[item.exerciseId];
      if (!ex) continue;
      volume[ex.primaryMuscle] += item.sets;
      for (const [secMuscle, factor] of Object.entries(ex.secondaryMuscles)) {
        const m = secMuscle as MuscleGroup;
        if (factor && volume[m] !== undefined) {
          volume[m] += item.sets * factor;
        }
      }
    }
  }

  for (const m of MUSCLE_ORDER) {
    volume[m] = Math.round(volume[m] * 10) / 10;
  }

  return volume;
}

export function evaluateWeeklyPlan(plan: WeeklyPlan, profile: UserProfile): PlanScoreBreakdown {
  const volume = computeMuscleVolume(plan);
  const activeDays = plan.days.filter((d) => !d.isRest && d.exercises.length > 0);
  const reasons: string[] = [];
  const actions: ScoreAction[] = [];

  // 1. Coverage (0–20): how many muscle groups receive meaningful volume (>= 4 sets/wk)
  const coreMuscles: MuscleGroup[] = [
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
  const covered = coreMuscles.filter((m) => volume[m] >= 4);
  const missed = coreMuscles.filter((m) => volume[m] < 4);
  const coverage = Math.round((covered.length / coreMuscles.length) * 20);

  if (missed.length === 0) {
    reasons.push('Every major muscle group gets meaningful weekly work.');
  } else {
    const names = missed.slice(0, 3).map((m) => MUSCLE_LABELS[m]).join(', ');
    reasons.push(`Light weekly coverage on ${names}.`);
  }

  // 2. Balance (0–20): push vs pull, quads vs posterior chain, upper vs lower
  const pushVol = volume.chest + volume.shoulders * 0.5 + volume.triceps * 0.5;
  const pullVol = volume.back + volume.biceps * 0.5;
  const pushPullRatio = pullVol > 0 ? pushVol / pullVol : pushVol > 0 ? 3 : 1;
  const pushPullScore = Math.max(0, 10 - Math.abs(1 - pushPullRatio) * 10);

  const quadVol = volume.quads;
  const postVol = volume.hamstrings + volume.glutes * 0.5;
  const legRatio = postVol > 0 ? quadVol / postVol : quadVol > 0 ? 2.5 : 1;
  const legScore = Math.max(0, 10 - Math.abs(1 - legRatio) * 8);

  const balance = Math.round(Math.min(20, pushPullScore + legScore));

  if (pushPullRatio > 1.35) {
    reasons.push('More pushing than pulling volume — add back work to balance posture.');
  } else if (pushPullRatio < 0.7) {
    reasons.push('Pulling exceeds pushing significantly this week.');
  } else {
    reasons.push('Push and pull volume are well balanced.');
  }

  // 3. Recovery (0–20): avoid hitting same primary muscle on consecutive days
  let conflictCount = 0;
  let firstConflict: {
    day: DayKey;
    targetDay: DayKey;
    muscle: MuscleGroup;
    exerciseUid: string;
    exerciseName: string;
  } | null = null;

  for (let i = 0; i < DAY_ORDER.length; i += 1) {
    const currDay = plan.days[i];
    const nextDay = plan.days[(i + 1) % DAY_ORDER.length];
    if (currDay.isRest || nextDay.isRest) continue;

    const currPrimaries = new Set(
      currDay.exercises
        .map((e) => EXERCISE_MAP[e.exerciseId]?.primaryMuscle)
        .filter((m): m is MuscleGroup => Boolean(m))
    );

    for (const item of nextDay.exercises) {
      const ex = EXERCISE_MAP[item.exerciseId];
      if (!ex) continue;
      if (currPrimaries.has(ex.primaryMuscle)) {
        conflictCount += 1;
        if (!firstConflict) {
          const restCandidate = plan.days.find((d) => {
            if (d.day === currDay.day || d.day === nextDay.day) return false;
            return !d.isRest && !d.exercises.some((e) => EXERCISE_MAP[e.exerciseId]?.primaryMuscle === ex.primaryMuscle);
          });
          const fallbackDay =
            restCandidate?.day ??
            plan.days.find((d) => d.isRest && d.day !== nextDay.day)?.day ??
            DAY_ORDER[(i + 3) % DAY_ORDER.length];
          firstConflict = {
            day: nextDay.day,
            targetDay: fallbackDay,
            muscle: ex.primaryMuscle,
            exerciseUid: item.uid,
            exerciseName: ex.name,
          };
        }
        break;
      }
    }
  }

  const recovery = Math.max(4, 20 - conflictCount * 5);
  if (conflictCount === 0) {
    reasons.push('No back-to-back primary muscle overlaps across the week.');
  } else if (firstConflict) {
    reasons.push(
      `${MUSCLE_LABELS[firstConflict.muscle]} is trained on back-to-back days ending ${DAY_LABELS[firstConflict.day].short}.`
    );
  }

  // 4. Volume fit (0–20): how well major muscles hit 10–20 weekly set target (slightly gentler for beginners)
  const targetMin = profile.experience === 'beginner' ? 7 : 10;
  const targetMax = 20;
  const majorMuscles: MuscleGroup[] = ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes'];
  let volPoints = 0;
  const overworkedMuscles: MuscleGroup[] = [];

  for (const m of majorMuscles) {
    const v = volume[m];
    if (v >= targetMin && v <= targetMax) {
      volPoints += 1;
    } else if (v >= targetMin * 0.65 && v < targetMin) {
      volPoints += 0.65;
    } else if (v > targetMax) {
      volPoints += 0.6;
      overworkedMuscles.push(m);
    } else if (v > 0) {
      volPoints += 0.3;
    }
  }
  const volumeFit = Math.round((volPoints / majorMuscles.length) * 20);

  if (overworkedMuscles.length > 0) {
    reasons.push(
      `${overworkedMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')} exceeds the 20-set weekly guideline.`
    );
  } else if (volumeFit >= 16) {
    reasons.push('Weekly sets land solidly inside the productive 10–20 set zone.');
  } else {
    reasons.push('A few muscle groups sit below the ideal 10–20 weekly set target.');
  }

  // 5. Goal fit (0–20): rep range and compound balance relative to user goal
  let totalExercises = 0;
  let compoundCount = 0;
  let repMatchCount = 0;

  for (const day of activeDays) {
    for (const item of day.exercises) {
      const ex = EXERCISE_MAP[item.exerciseId];
      if (!ex) continue;
      totalExercises += 1;
      if (ex.compound) compoundCount += 1;

      if (profile.goal === 'strength') {
        if ((ex.compound && item.reps <= 9) || (!ex.compound && item.reps <= 14)) repMatchCount += 1;
      } else if (profile.goal === 'muscle') {
        if (item.reps >= 6 && item.reps <= 16) repMatchCount += 1;
      } else if (profile.goal === 'fat_loss') {
        if (item.reps >= 8 && item.reps <= 20) repMatchCount += 1;
      } else {
        repMatchCount += 1;
      }
    }
  }

  const compoundRatio = totalExercises > 0 ? compoundCount / totalExercises : 0;
  const repRatio = totalExercises > 0 ? repMatchCount / totalExercises : 0;
  const dayMatch = Math.max(0, 1 - Math.abs(activeDays.length - profile.daysPerWeek) * 0.25);
  const goalFit = Math.round(
    Math.min(20, (compoundRatio >= 0.45 ? 7 : 4) + repRatio * 8 + dayMatch * 5)
  );

  // Build actionable Add / Move / Remove suggestions (max 3 crisp fixes)
  const available = getAvailableExercises(profile.equipment);

  // Fix 1: Move conflicting back-to-back exercise
  if (firstConflict) {
    actions.push({
      id: `move_${firstConflict.exerciseUid}`,
      type: 'move',
      title: `Move ${firstConflict.exerciseName} to ${DAY_LABELS[firstConflict.targetDay].short}`,
      reason: `Separates back-to-back ${MUSCLE_LABELS[firstConflict.muscle].toLowerCase()} work for better recovery.`,
      impact: '+5 recovery',
      day: firstConflict.day,
      targetDay: firstConflict.targetDay,
      exerciseUid: firstConflict.exerciseUid,
    });
  }

  // Fix 2: Remove excess volume if a muscle is > 20 sets
  if (overworkedMuscles.length > 0) {
    const m = overworkedMuscles[0];
    let candidate: { day: DayKey; uid: string; name: string } | null = null;
    for (const day of [...activeDays].sort((a, b) => b.exercises.length - a.exercises.length)) {
      const exItem = [...day.exercises].reverse().find((it) => {
        const ex = EXERCISE_MAP[it.exerciseId];
        return ex?.primaryMuscle === m && !ex.compound;
      }) ?? day.exercises.find((it) => EXERCISE_MAP[it.exerciseId]?.primaryMuscle === m);
      if (exItem) {
        candidate = {
          day: day.day,
          uid: exItem.uid,
          name: EXERCISE_MAP[exItem.exerciseId]?.name ?? 'Exercise',
        };
        break;
      }
    }
    if (candidate) {
      actions.push({
        id: `remove_${candidate.uid}`,
        type: 'remove',
        title: `Remove ${candidate.name} from ${DAY_LABELS[candidate.day].short}`,
        reason: `${MUSCLE_LABELS[m]} is at ${volume[m]} sets this week — trimming brings it inside 10–20 sets.`,
        impact: '+volume fit',
        day: candidate.day,
        exerciseUid: candidate.uid,
      });
    }
  }

  // Fix 3: Add missing or lowest-volume muscle groups
  const sortedByGap = MUSCLE_ORDER
    .map((m) => ({ muscle: m, vol: volume[m] }))
    .filter((entry) => entry.vol < 7)
    .sort((a, b) => a.vol - b.vol);

  for (const gap of sortedByGap) {
    if (actions.length >= 3) break;
    const recExercise =
      available.find((ex) => ex.primaryMuscle === gap.muscle && !ex.compound) ??
      available.find((ex) => ex.primaryMuscle === gap.muscle);
    if (!recExercise) continue;

    // Pick shortest active day that doesn't already have this exact exercise
    const targetDayObj =
      [...activeDays]
        .filter((d) => !d.exercises.some((e) => e.exerciseId === recExercise.id))
        .sort((a, b) => a.exercises.length - b.exercises.length)[0] ?? activeDays[0];
    if (!targetDayObj) continue;

    actions.push({
      id: `add_${gap.muscle}_${recExercise.id}`,
      type: 'add',
      title: `Add ${recExercise.name} on ${DAY_LABELS[targetDayObj.day].short}`,
      reason: `${MUSCLE_LABELS[gap.muscle]} is at ${gap.vol} planned sets this week.`,
      impact: '+coverage',
      day: targetDayObj.day,
      exerciseId: recExercise.id,
      sets: 3,
      reps: recExercise.defaultReps,
    });
  }

  const total = Math.max(0, Math.min(100, coverage + balance + recovery + volumeFit + goalFit));

  return {
    total,
    coverage,
    balance,
    recovery,
    volumeFit,
    goalFit,
    muscleVolume: volume,
    reasons: reasons.slice(0, 4),
    actions: actions.slice(0, 3),
  };
}

export function applyScoreAction(plan: WeeklyPlan, action: ScoreAction): WeeklyPlan {
  const days = plan.days.map((d) => ({ ...d, exercises: [...d.exercises] }));

  if (action.type === 'add' && action.exerciseId) {
    const target = days.find((d) => d.day === action.day);
    if (target) {
      target.isRest = false;
      if (target.label === 'Rest & recovery') target.label = 'Added session';
      target.exercises.push({
        uid: uid('pl'),
        exerciseId: action.exerciseId,
        sets: action.sets ?? 3,
        reps: action.reps ?? 12,
      });
    }
  } else if (action.type === 'remove' && action.exerciseUid) {
    const target = days.find((d) => d.day === action.day);
    if (target) {
      target.exercises = target.exercises.filter((e) => e.uid !== action.exerciseUid);
      if (target.exercises.length === 0) {
        target.isRest = true;
        target.label = 'Rest & recovery';
      }
    }
  } else if (action.type === 'move' && action.exerciseUid && action.targetDay) {
    const source = days.find((d) => d.day === action.day);
    const dest = days.find((d) => d.day === action.targetDay);
    if (source && dest) {
      const idx = source.exercises.findIndex((e) => e.uid === action.exerciseUid);
      if (idx !== -1) {
        const [item] = source.exercises.splice(idx, 1);
        dest.isRest = false;
        if (dest.label === 'Rest & recovery') dest.label = 'Moved work';
        dest.exercises.push(item);
        if (source.exercises.length === 0) {
          source.isRest = true;
          source.label = 'Rest & recovery';
        }
      }
    }
  }

  return {
    ...plan,
    days,
    updatedAt: new Date().toISOString(),
  };
}
