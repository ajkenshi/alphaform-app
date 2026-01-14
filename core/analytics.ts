import type { MeasurementLog, User, Workset } from './models';
import { isISODateString } from './date';
import { formatCardioDistance, formatDurationMinutes } from './cardio';

type WorkoutStats = {
  totalWorkouts: number;
  workoutsLast7: number;
  workoutsLast30: number;
  strengthSetsLast7: number;
  strengthSetsLast30: number;
  cardioMinutesLast7: number;
  cardioMinutesLast30: number;
};

type TopExercise = { exerciseId: string; name: string; count: number };
type PREntry = { exerciseId: string; name: string; maxWeight: number };
type MeasurementTrend = { key: keyof MeasurementLog; delta: number } | null;

export function getWorkoutStats(user: User | null): WorkoutStats {
  if (!user) {
    return {
      totalWorkouts: 0,
      workoutsLast7: 0,
      workoutsLast30: 0,
      strengthSetsLast7: 0,
      strengthSetsLast30: 0,
      cardioMinutesLast7: 0,
      cardioMinutesLast30: 0,
    };
  }
  const logs = Array.isArray(user.logs) ? user.logs : [];
  const totalWorkouts = logs.length;
  const cutoff7 = daysAgoISO(7);
  const cutoff30 = daysAgoISO(30);

  let workoutsLast7 = 0;
  let workoutsLast30 = 0;
  let strengthSetsLast7 = 0;
  let strengthSetsLast30 = 0;
  let cardioMinutesLast7 = 0;
  let cardioMinutesLast30 = 0;

  logs.forEach((log) => {
    if (!isISODateString(log.date)) return;
    if (log.date >= cutoff7) workoutsLast7 += 1;
    if (log.date >= cutoff30) workoutsLast30 += 1;
    const worksets = Array.isArray(log.worksets) ? log.worksets : [];
    worksets.forEach((set) => {
      if (set.type === 'cardio') {
        const minutes = Number(set.durationMinutes) || 0;
        if (log.date >= cutoff7) cardioMinutesLast7 += minutes;
        if (log.date >= cutoff30) cardioMinutesLast30 += minutes;
      } else {
        if (log.date >= cutoff7) strengthSetsLast7 += 1;
        if (log.date >= cutoff30) strengthSetsLast30 += 1;
      }
    });
  });

  return {
    totalWorkouts,
    workoutsLast7,
    workoutsLast30,
    strengthSetsLast7,
    strengthSetsLast30,
    cardioMinutesLast7,
    cardioMinutesLast30,
  };
}

export function getTopExercises(user: User | null, limit = 5): TopExercise[] {
  if (!user) return [];
  const counts = new Map<string, TopExercise>();
  const logs = Array.isArray(user.logs) ? user.logs : [];
  logs.forEach((log) => {
    const worksets = Array.isArray(log.worksets) ? log.worksets : [];
    worksets.forEach((set) => {
      const key = set.exerciseId || set.exercise;
      const entry = counts.get(key) || { exerciseId: key, name: set.exercise, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    });
  });
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function getPRs(user: User | null): PREntry[] {
  if (!user) return [];
  const map = new Map<string, PREntry>();
  const logs = Array.isArray(user.logs) ? user.logs : [];
  logs.forEach((log) => {
    const worksets = Array.isArray(log.worksets) ? log.worksets : [];
    worksets.forEach((set) => {
      if (set.type === 'cardio') return;
      const weight = Number(set.weight) || 0;
      if (weight <= 0) return;
      const key = set.exerciseId || set.exercise;
      const entry = map.get(key) || { exerciseId: key, name: set.exercise, maxWeight: 0 };
      if (weight > entry.maxWeight) {
        entry.maxWeight = weight;
      }
      map.set(key, entry);
    });
  });
  return Array.from(map.values()).sort((a, b) => b.maxWeight - a.maxWeight);
}

export function getMeasurementTrends(user: User | null): {
  weightChange30: MeasurementTrend;
  waistChange30: MeasurementTrend;
} {
  if (!user || !Array.isArray(user.measurementLogs)) {
    return { weightChange30: null, waistChange30: null };
  }
  const cutoff30 = daysAgoISO(30);
  const entries = user.measurementLogs
    .filter((entry) => isISODateString(entry.date))
    .sort((a, b) => (a.date > b.date ? 1 : -1));
  const recent = entries.filter((entry) => entry.date >= cutoff30);

  return {
    weightChange30: computeTrend(recent, 'weight'),
    waistChange30: computeTrend(recent, 'waist'),
  };
}

function computeTrend(entries: MeasurementLog[], key: keyof MeasurementLog): MeasurementTrend {
  if (entries.length < 2) return null;
  const first = entries.find((entry) => typeof entry[key] === 'number');
  const last = [...entries].reverse().find((entry) => typeof entry[key] === 'number');
  if (!first || !last) return null;
  const delta = (last[key] as number) - (first[key] as number);
  return { key, delta };
}

function daysAgoISO(days: number): string {
  const now = new Date();
  now.setDate(now.getDate() - days);
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatWorkoutSetLabel(set: Workset): string {
  if (set.type === 'cardio') {
    const durationText = formatDurationMinutes(set.durationMinutes);
    const distanceText = set.distance
      ? ` - ${formatCardioDistance(set.distance, set.exerciseId, 'imperial')}`
      : '';
    return `${durationText}${distanceText}`;
  }
  return `${set.reps} reps - ${set.weight} weight`;
}
