import type { User, Workset, WorkoutLog } from './models';
import { sortByDateDesc } from './date';

export type StrengthGroupKey = 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'legs';

type StrengthScore = {
  score: number;
  rawScore: number;
  rankPlus: number;
  tier: string;
  label: string;
};

type StrengthMetrics = {
  overall: StrengthScore;
  stamina: StrengthScore;
  groups: Record<StrengthGroupKey, StrengthScore>;
};

const GROUPS: StrengthGroupKey[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs'];

const NORM_RATIOS: Record<
  StrengthGroupKey,
  {
    male: number;
    female: number;
  }
> = {
  chest: { male: 1.0, female: 0.6 },
  back: { male: 1.1, female: 0.7 },
  shoulders: { male: 0.7, female: 0.45 },
  biceps: { male: 0.6, female: 0.35 },
  triceps: { male: 0.5, female: 0.35 },
  legs: { male: 1.4, female: 1.1 },
};

export function computeStrengthMetrics(user: User | null): StrengthMetrics {
  const defaults: StrengthMetrics = {
    overall: buildScore(0, 0),
    stamina: buildScore(0, 0),
    groups: {
      chest: buildScore(0, 0),
      back: buildScore(0, 0),
      shoulders: buildScore(0, 0),
      biceps: buildScore(0, 0),
      triceps: buildScore(0, 0),
      legs: buildScore(0, 0),
    },
  };

  if (!user) return defaults;

  const bodyWeight = getCurrentBodyWeight(user);
  if (!bodyWeight || bodyWeight <= 0) return defaults;

  const gender = (user.gender || '').toLowerCase().startsWith('f') ? 'female' : 'male';
  const ageFactor = ageAdjustment(user.age ?? null);
  const logs = Array.isArray(user.logs) ? user.logs : [];
  const now = new Date();
  const recentWindow = 28;
  const prevWindow = 56;
  const recentStart = addDays(now, -recentWindow);
  const prevStart = addDays(now, -prevWindow);

  const groupScores: Record<StrengthGroupKey, StrengthScore> = { ...defaults.groups };

  GROUPS.forEach((group) => {
    const bestOverall = getBest1Rm(logs, group);
    const bestRecent = getBest1Rm(logs, group, recentStart, now);
    const bestPrev = getBest1Rm(logs, group, prevStart, recentStart);
    const volume4w = getVolume(logs, group, recentStart, now);
    const activeWeeks = countActiveWeeks(logs, group, prevStart, now);

    const ratio = bestOverall / bodyWeight;
    const norm = NORM_RATIOS[group][gender] * ageFactor;
    const relScore = clamp((ratio / norm) * 60, 0, 140);

    const volumePerWeek = volume4w / 4;
    const volumeDenom = bodyWeight * 50;
    const volumeScore = clamp((volumePerWeek / volumeDenom) * 100, 0, 140);

    const consistencyScore = clamp((activeWeeks / 8) * 100, 0, 120);

    const prScore = computePrScore(bestRecent, bestPrev);

    const rawScore =
      relScore * 0.45 + prScore * 0.25 + volumeScore * 0.2 + consistencyScore * 0.1;
    groupScores[group] = buildScore(rawScore);
  });

  const stamina = computeStaminaScore(logs, bodyWeight, prevStart, now, recentStart);
  const avgGroupScore =
    GROUPS.reduce((sum, key) => sum + groupScores[key].score, 0) / GROUPS.length;
  const overallRaw = avgGroupScore * 0.8 + stamina.score * 0.2;
  const overall = buildScore(overallRaw);

  return {
    overall,
    stamina,
    groups: groupScores,
  };
}

function computeStaminaScore(
  logs: WorkoutLog[],
  bodyWeight: number,
  windowStart: Date,
  windowEnd: Date,
  recentStart: Date,
): StrengthScore {
  const recentLogs = logs.filter((log) => isWithin(log.date, recentStart, windowEnd));
  const recent4LogsCount = recentLogs.length;
  const sessionsPerWeek = recent4LogsCount / 4;
  const sessionScore = clamp((sessionsPerWeek / 5) * 100, 0, 120);

  const activeWeeks = countActiveWeeks(logs, null, windowStart, windowEnd);
  const consistencyScore = clamp((activeWeeks / 8) * 100, 0, 120);

  const cardioWeeks = countActiveWeeks(logs, 'cardio', windowStart, windowEnd);
  const cardioConsistency = clamp((cardioWeeks / 8) * 100, 0, 120);

  const strengthVolume4w = getVolume(logs, null, recentStart, windowEnd);
  const strengthVolumePerWeek = strengthVolume4w / 4;
  const strengthVolumeScore = clamp(
    (strengthVolumePerWeek / (bodyWeight * 50)) * 100,
    0,
    140,
  );

  const cardioMinutes4w = getCardioMinutes(logs, recentStart, windowEnd);
  const cardioMinutesPerWeek = cardioMinutes4w / 4;
  const cardioScore = clamp((cardioMinutesPerWeek / 150) * 100, 0, 140);

  const rawScore =
    sessionScore * 0.2 +
    consistencyScore * 0.2 +
    strengthVolumeScore * 0.1 +
    cardioScore * 0.35 +
    cardioConsistency * 0.15;

  return buildScore(rawScore);
}

function getBest1Rm(
  logs: WorkoutLog[],
  group: StrengthGroupKey,
  start?: Date,
  end?: Date,
): number {
  let max = 0;
  logs.forEach((log) => {
    if (start && end && !isWithin(log.date, start, end)) return;
    log.worksets.forEach((ws) => {
      if (!isStrength(ws) || ws.group !== group) return;
      const oneRm = ws.weight * (1 + ws.reps / 30);
      if (oneRm > max) max = oneRm;
    });
  });
  return max;
}

function getVolume(
  logs: WorkoutLog[],
  group: StrengthGroupKey | null,
  start: Date,
  end: Date,
): number {
  let total = 0;
  logs.forEach((log) => {
    if (!isWithin(log.date, start, end)) return;
    log.worksets.forEach((ws) => {
      if (!isStrength(ws)) return;
      if (group && ws.group !== group) return;
      total += ws.reps * ws.weight;
    });
  });
  return total;
}

function getCardioMinutes(logs: WorkoutLog[], start: Date, end: Date): number {
  let total = 0;
  logs.forEach((log) => {
    if (!isWithin(log.date, start, end)) return;
    log.worksets.forEach((ws) => {
      if (ws.type !== 'cardio') return;
      total += ws.durationMinutes;
    });
  });
  return total;
}

function countActiveWeeks(
  logs: WorkoutLog[],
  group: StrengthGroupKey | 'cardio' | null,
  start: Date,
  end: Date,
): number {
  const weeks = new Set<string>();
  logs.forEach((log) => {
    if (!isWithin(log.date, start, end)) return;
    const hasGroup = log.worksets.some((ws) => {
      if (group === null) return ws.type === 'strength' || ws.type === 'cardio';
      if (group === 'cardio') return ws.type === 'cardio';
      return isStrength(ws) && ws.group === group;
    });
    if (hasGroup) {
      const key = getWeekKey(log.date);
      if (key) weeks.add(key);
    }
  });
  return weeks.size;
}

function computePrScore(bestRecent: number, bestPrev: number): number {
  if (bestRecent === 0 && bestPrev === 0) return 0;
  if (bestRecent > 0 && bestPrev === 0) return 70;
  if (bestRecent <= 0 || bestPrev <= 0) return 40;
  const change = (bestRecent - bestPrev) / bestPrev;
  if (change >= 0.02) {
    return clamp(70 + change * 300, 70, 140);
  }
  return 50;
}

function buildScore(rawScore: number, overrideScore?: number): StrengthScore {
  const score = clamp(Math.round(overrideScore ?? rawScore), 0, 100);
  const rankPlus = rawScore >= 100 ? Math.floor(rawScore / 100) : 0;
  const tier = getTier(score, rankPlus);
  const label = rankPlus > 0 ? `${tier}` : `${tier} (${score})`;
  return { score, rawScore, rankPlus, tier, label };
}

function getTier(score: number, rankPlus: number): string {
  if (rankPlus > 0) return `Elite +${rankPlus}`;
  if (score >= 85) return 'Elite';
  if (score >= 65) return 'Advanced';
  if (score >= 45) return 'Intermediate';
  if (score >= 25) return 'Novice';
  return 'Beginner';
}

function getCurrentBodyWeight(user: User): number | null {
  const entries = Array.isArray(user.measurementLogs) ? user.measurementLogs : [];
  const latest = sortByDateDesc(entries).find((entry) => typeof entry.weight === 'number');
  if (latest && typeof latest.weight === 'number') return latest.weight;
  return typeof user.startWeight === 'number' ? user.startWeight : null;
}

function ageAdjustment(age: number | null): number {
  if (!age) return 1;
  if (age <= 35) return 1;
  if (age <= 45) return 0.95;
  if (age <= 55) return 0.9;
  return 0.82;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function isWithin(dateStr: string, start: Date, end: Date): boolean {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return false;
  return date >= start && date <= end;
}

function getWeekKey(dateStr: string): string | null {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return null;
  const temp = new Date(date.getTime());
  temp.setHours(0, 0, 0, 0);
  temp.setDate(temp.getDate() + 3 - ((temp.getDay() + 6) % 7));
  const week1 = new Date(temp.getFullYear(), 0, 4);
  const diff = temp.getTime() - week1.getTime();
  const week = 1 + Math.round(diff / 604800000);
  return `${temp.getFullYear()}-W${week}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

function isStrength(ws: Workset): ws is Workset & { type: 'strength' } {
  return ws.type === 'strength';
}
