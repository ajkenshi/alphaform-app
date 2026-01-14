import type { MeasurementLog, StrengthLoadType, Workset, WorkoutLog } from './models';
import { isStairClimber, parseDurationInput } from './cardio';

export function sanitizeText(value: unknown, maxLen = 60): string {
  const text = (value ?? '').toString().trim();
  if (!maxLen || maxLen <= 0) return text;
  return text.slice(0, maxLen);
}

export function toNumberSafe(
  value: unknown,
  options: { allowZero?: boolean; min?: number; max?: number } = {},
): number | null {
  const num = parseFloat(String(value));
  if (Number.isNaN(num)) return null;
  if (!options.allowZero && num <= 0) return null;
  if (typeof options.min === 'number' && num < options.min) return null;
  if (typeof options.max === 'number' && num > options.max) return null;
  return num;
}

export function isValidDateString(dateStr: string): boolean {
  return typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

export function normalizeWorkset(input: Partial<Workset> & { type?: string }): Workset {
  const rawGroup = (input.group ?? '').toString().toLowerCase();
  const type = input.type === 'cardio' || rawGroup === 'cardio' ? 'cardio' : 'strength';
  const group = rawGroup || (type === 'cardio' ? 'cardio' : 'strength');
  const exerciseId = sanitizeText(input.exerciseId ?? 'unknown', 80) || 'unknown';
  const exercise = sanitizeText(input.exercise ?? exerciseId, 80) || exerciseId;

  if (type === 'cardio') {
    const durationInput =
      (input as { durationMinutes?: unknown; duration?: unknown })?.durationMinutes ??
      (input as { duration?: unknown })?.duration ??
      '';
    const parsedDuration = parseDurationInput(String(durationInput));
    const durationMinutes = Math.min(Math.max(parsedDuration ?? 1, 1), 600);
    const isStair = isStairClimber(exerciseId);
    const maxDistance = isStair ? 50000 : 200;
    const rawDistance = toNumberSafe((input as { distance?: unknown })?.distance, {
      min: 0,
      max: maxDistance,
      allowZero: true,
    });
    const distance =
      typeof rawDistance === 'number' && rawDistance > 0
        ? isStair
          ? Math.round(rawDistance)
          : rawDistance
        : null;
    return {
      type: 'cardio',
      group: 'cardio',
      exerciseId,
      exercise,
      sets: 1,
      durationMinutes,
      distance,
    };
  }

  const reps =
    toNumberSafe((input as { repsPerSet?: unknown; reps?: unknown })?.repsPerSet ??
      (input as { reps?: unknown })?.reps, { min: 1, max: 200, allowZero: false }) ?? 1;
  const rawWeight = toNumberSafe((input as { weight?: unknown })?.weight, {
    min: 0,
    max: 2000,
    allowZero: true,
  });
  const weight = rawWeight && rawWeight > 0 ? rawWeight : 1;
  const loadType = normalizeLoadType((input as { loadType?: unknown })?.loadType);
  const addedWeight = toNumberSafe((input as { addedWeight?: unknown })?.addedWeight, {
    min: 0,
    max: 2000,
    allowZero: true,
  });
  const assistance = toNumberSafe((input as { assistance?: unknown })?.assistance, {
    min: 0,
    max: 2000,
    allowZero: true,
  });

  return {
    type: 'strength',
    group,
    exerciseId,
    exercise,
    sets: 1,
    reps,
    repsPerSet: reps,
    weight,
    ...(loadType ? { loadType } : {}),
    ...(typeof addedWeight === 'number' ? { addedWeight } : {}),
    ...(typeof assistance === 'number' ? { assistance } : {}),
  };
}

export function normalizeWorkoutLog(input: Partial<WorkoutLog>): WorkoutLog {
  const date = normalizeDate(input.date);
  const name = sanitizeText(input.name ?? '', 50);
  const bodyWeight = normalizeBodyWeight(
    input.bodyWeight ?? (input as { weight?: unknown }).weight,
  );
  const worksets = Array.isArray(input.worksets)
    ? input.worksets.map((workset) => normalizeWorkset(workset))
    : [];

  return {
    date,
    name,
    bodyWeight,
    worksets,
  };
}

export function normalizeMeasurementEntry(input: Partial<MeasurementLog>): MeasurementLog {
  const date = normalizeDate(input.date);
  const fields = [
    'chest',
    'arms',
    'waist',
    'hips',
    'thighs',
    'calves',
    'neck',
    'weight',
  ] as const;
  const normalized: MeasurementLog = { date };

  fields.forEach((key) => {
    const val = toNumberSafe(input[key], { min: 0, max: 300, allowZero: true });
    if (typeof val === 'number') {
      normalized[key] = val;
    }
  });

  return normalized;
}

function normalizeDate(value: unknown): string {
  const date = (value ?? '').toString();
  if (isValidDateString(date)) return date;
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function normalizeBodyWeight(value: unknown): number | null {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  return value;
}

function normalizeLoadType(value: unknown): StrengthLoadType | undefined {
  if (value === 'weighted' || value === 'bodyweight' || value === 'assisted') {
    return value;
  }
  return undefined;
}
