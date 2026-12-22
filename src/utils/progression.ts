import { ProgressionEntry } from '../types/gyro';

export interface ProgressionSuggestion {
  sets: number;
  reps: number;
  hintLine: string;
  isFirstTime: boolean;
  bumpedSet: boolean;
}

/**
 * Simple progression without spreadsheets:
 * - Tracks one target sets×reps line per exercise.
 * - Adds +1 rep each completed session, capped at 20 reps.
 * - At 20 reps, adds +1 set (capped at 6 sets) and resets reps cleanly toward 10–12.
 */
export function getProgressionSuggestion(
  exerciseId: string,
  plannedSets: number,
  plannedReps: number,
  progressionMap: Record<string, ProgressionEntry>
): ProgressionSuggestion {
  const entry = progressionMap[exerciseId];
  if (!entry) {
    return {
      sets: plannedSets,
      reps: plannedReps,
      hintLine: `Target today ${plannedSets}×${plannedReps} · builds from here`,
      isFirstTime: true,
      bumpedSet: false,
    };
  }

  let nextSets = entry.lastSets;
  let nextReps = entry.lastReps;
  let bumpedSet = false;

  if (entry.lastReps < 20) {
    nextReps = entry.lastReps + 1;
  } else if (entry.lastSets < 6) {
    nextSets = entry.lastSets + 1;
    nextReps = 12;
    bumpedSet = true;
  } else {
    nextReps = 20;
  }

  const label = bumpedSet
    ? `Last time ${entry.lastSets}×${entry.lastReps} · try ${nextSets}×${nextReps}`
    : `Last time ${entry.lastSets}×${entry.lastReps} · try ${nextSets}×${nextReps}`;

  return {
    sets: nextSets,
    reps: nextReps,
    hintLine: label,
    isFirstTime: false,
    bumpedSet,
  };
}
