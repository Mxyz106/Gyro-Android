import { MUSCLE_LABELS, MUSCLE_ORDER, formatWeight } from '../data/constants';
import { EXERCISE_MAP } from '../data/exercises';
import {
  BodyweightEntry,
  CompletedWorkoutLog,
  MuscleGroup,
  UserProfile,
  WeeklyPlan,
} from '../types/gyro';
import { computeMuscleVolume } from './scoreEngine';

export interface WeeklyReportSummary {
  weekKey: string;
  sessionsCompleted: number;
  sessionsPlanned: number;
  completedVolume: Record<MuscleGroup, number>;
  plannedVolume: Record<MuscleGroup, number>;
  weightCurrent: BodyweightEntry | null;
  weightPrevious: BodyweightEntry | null;
  weightDeltaKg: number | null;
  weightDeltaPct: number | null;
  weightVerdict: {
    headline: string;
    detail: string;
    tone: 'positive' | 'neutral' | 'caution';
  };
  recommendations: string[];
}

export function buildWeeklyReport(
  weekKey: string,
  profile: UserProfile,
  plan: WeeklyPlan | null,
  logs: CompletedWorkoutLog[],
  bodyweights: BodyweightEntry[]
): WeeklyReportSummary {
  const weekLogs = logs.filter((l) => l.weekKey === weekKey);
  const completedVolume = Object.fromEntries(MUSCLE_ORDER.map((m) => [m, 0])) as Record<MuscleGroup, number>;

  for (const log of weekLogs) {
    for (const item of log.exercises) {
      const ex = EXERCISE_MAP[item.exerciseId];
      if (!ex) continue;
      completedVolume[ex.primaryMuscle] += item.sets;
      for (const [sec, factor] of Object.entries(ex.secondaryMuscles)) {
        const m = sec as MuscleGroup;
        if (factor && completedVolume[m] !== undefined) {
          completedVolume[m] += item.sets * factor;
        }
      }
    }
  }

  for (const m of MUSCLE_ORDER) {
    completedVolume[m] = Math.round(completedVolume[m] * 10) / 10;
  }

  const plannedVolume = plan
    ? computeMuscleVolume(plan)
    : (Object.fromEntries(MUSCLE_ORDER.map((m) => [m, 0])) as Record<MuscleGroup, number>);

  const sessionsPlanned = plan ? plan.days.filter((d) => !d.isRest && d.exercises.length > 0).length : profile.daysPerWeek;
  const sessionsCompleted = weekLogs.length;

  const sortedWeights = [...bodyweights].sort((a, b) => a.weekKey.localeCompare(b.weekKey));
  const currentIdx = sortedWeights.findIndex((b) => b.weekKey === weekKey);
  const weightCurrent = currentIdx >= 0 ? sortedWeights[currentIdx] : null;
  const weightPrevious =
    currentIdx > 0
      ? sortedWeights[currentIdx - 1]
      : currentIdx === -1 && sortedWeights.length > 0
      ? sortedWeights[sortedWeights.length - 1]
      : null;

  const weightDeltaKg =
    weightCurrent && weightPrevious ? Math.round((weightCurrent.weightKg - weightPrevious.weightKg) * 10) / 10 : null;
  const weightDeltaPct =
    weightDeltaKg !== null && weightPrevious && weightPrevious.weightKg > 0
      ? Math.round((weightDeltaKg / weightPrevious.weightKg) * 1000) / 10
      : null;

  // Goal-aware interpretation: down isn't always good, up isn't always bad.
  let weightVerdict: WeeklyReportSummary['weightVerdict'];
  if (!weightCurrent) {
    weightVerdict = {
      headline: 'Log this week’s weight for full context',
      detail: 'One calm weigh-in per week lets Gyro read your trend alongside completed training volume.',
      tone: 'neutral',
    };
  } else if (weightDeltaKg === null || weightDeltaPct === null) {
    weightVerdict = {
      headline: `Baseline logged at ${formatWeight(weightCurrent.weightKg, profile.unit)}`,
      detail: 'Next week’s entry unlocks your goal-aware weekly rate of change.',
      tone: 'neutral',
    };
  } else {
    const absSign = weightDeltaKg > 0 ? '+' : '';
    const formattedDelta = `${absSign}${formatWeight(weightDeltaKg, profile.unit)} (${absSign}${weightDeltaPct.toFixed(1)}%)`;

    if (profile.goal === 'muscle') {
      if (weightDeltaPct >= 0.1 && weightDeltaPct <= 0.6) {
        weightVerdict = {
          headline: 'Steady lean-gain pace',
          detail: `${formattedDelta} supports muscle growth while keeping unwanted fat gain minimal.`,
          tone: 'positive',
        };
      } else if (weightDeltaPct > 0.6) {
        weightVerdict = {
          headline: 'Rising faster than target',
          detail: `${formattedDelta} is brisk for lean building. Consider easing daily calories slightly if waist size is climbing quickly.`,
          tone: 'caution',
        };
      } else if (weightDeltaPct >= -0.2) {
        weightVerdict = {
          headline: 'Weight held mostly steady',
          detail: `${formattedDelta} works well for recomposition, though a small surplus helps fuel faster muscle gain.`,
          tone: 'neutral',
        };
      } else {
        weightVerdict = {
          headline: 'Trending down during a build phase',
          detail: `${formattedDelta} can slow recovery and hypertrophy. Check meal consistency and protein intake.`,
          tone: 'caution',
        };
      }
    } else if (profile.goal === 'fat_loss') {
      if (weightDeltaPct <= -0.2 && weightDeltaPct >= -0.9) {
        weightVerdict = {
          headline: 'Sustainable fat-loss pace',
          detail: `${formattedDelta} is right in the zone for losing body fat while protecting muscle.`,
          tone: 'positive',
        };
      } else if (weightDeltaPct < -0.9) {
        weightVerdict = {
          headline: 'Dropping quickly — watch recovery',
          detail: `${formattedDelta} is aggressive. Adding a modest meal bump helps preserve strength and muscle.`,
          tone: 'caution',
        };
      } else if (weightDeltaPct <= 0.2) {
        weightVerdict = {
          headline: 'Scale paused this week',
          detail: `${formattedDelta} can simply be water shifts. If flat two weeks running, trim intake slightly or add daily steps.`,
          tone: 'neutral',
        };
      } else {
        weightVerdict = {
          headline: 'Trending up during fat loss',
          detail: `${formattedDelta}. Review weekend snacks, sleep, and daily movement before adjusting your workout plan.`,
          tone: 'caution',
        };
      }
    } else if (profile.goal === 'strength') {
      if (weightDeltaPct >= -0.2 && weightDeltaPct <= 0.5) {
        weightVerdict = {
          headline: 'Supportive weight for strength',
          detail: `${formattedDelta} keeps energy reliable without unnecessary fatigue.`,
          tone: 'positive',
        };
      } else if (weightDeltaPct < -0.2) {
        weightVerdict = {
          headline: 'Lighter trend — prioritize fueling',
          detail: `${formattedDelta} can occasionally dip bar speed and recovery between heavy compounds.`,
          tone: 'caution',
        };
      } else {
        weightVerdict = {
          headline: 'Gaining steadily',
          detail: `${formattedDelta}. Keep sleep and protein high so added weight translates into stronger reps.`,
          tone: 'neutral',
        };
      }
    } else {
      if (Math.abs(weightDeltaPct) <= 0.4) {
        weightVerdict = {
          headline: 'Balanced and consistent',
          detail: `${formattedDelta} sits right in a calm maintenance band.`,
          tone: 'positive',
        };
      } else {
        weightVerdict = {
          headline: weightDeltaPct > 0 ? 'Slight upward shift' : 'Slight downward shift',
          detail: `${formattedDelta}. Check sleep, hydration, and meal regularity over the next week.`,
          tone: 'neutral',
        };
      }
    }
  }

  // Up to 3 practical recommendations for next week
  const recommendations: string[] = [];

  if (sessionsCompleted === 0) {
    recommendations.push(
      'Start with your shortest session this week — checking off even one workout builds momentum and unlocks real coverage data.'
    );
  } else if (sessionsCompleted < sessionsPlanned) {
    recommendations.push(
      `You completed ${sessionsCompleted} of ${sessionsPlanned} planned workouts. Try Quick mode on busy days instead of skipping the session entirely.`
    );
  } else {
    recommendations.push(
      `All ${sessionsPlanned} planned sessions completed. Keep your progression nudges moving by +1 rep where reps feel controlled.`
    );
  }

  const underTrained = MUSCLE_ORDER.filter(
    (m) => plannedVolume[m] >= 6 && completedVolume[m] < plannedVolume[m] * 0.6
  );
  if (underTrained.length > 0) {
    const names = underTrained.slice(0, 2).map((m) => MUSCLE_LABELS[m]).join(' and ');
    recommendations.push(
      `${names} finished below planned volume. Prioritizing ${MUSCLE_LABELS[underTrained[0]].toLowerCase()} early next week brings balance right back.`
    );
  } else if (sessionsCompleted > 0) {
    const hitTarget = MUSCLE_ORDER.filter((m) => completedVolume[m] >= 8).length;
    if (hitTarget < 5) {
      recommendations.push(
        'Most muscle groups are still warming up toward the 10–20 set zone. Focus on hitting your primary compound sets cleanly.'
      );
    }
  }

  if (weightVerdict.tone === 'caution') {
    recommendations.push(
      profile.goal === 'muscle'
        ? 'Pair your training week with one extra protein-rich meal or snack to match your building goal.'
        : 'Keep protein consistent and aim for 7+ hours of sleep to protect recovery while weight moves.'
    );
  } else if (!weightCurrent) {
    recommendations.push(
      'Pick one calm morning each week to log bodyweight so Gyro can read your trend without daily noise.'
    );
  }

  return {
    weekKey,
    sessionsCompleted,
    sessionsPlanned,
    completedVolume,
    plannedVolume,
    weightCurrent,
    weightPrevious,
    weightDeltaKg,
    weightDeltaPct,
    weightVerdict,
    recommendations: recommendations.slice(0, 3),
  };
}
