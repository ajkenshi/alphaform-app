import type { MeasurementLog, Workset, WorkoutLog } from './models';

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
    const durationMinutes =
      toNumberSafe((input as { durationMinutes?: unknown; duration?: unknown })?.durationMinutes ??
        (input as { duration?: unknown })?.duration, {
        min: 1,
        max: 600,
        allowZero: false,
      }) ?? 1;
    const distance = toNumberSafe((input as { distance?: unknown })?.distance, {
      min: 0,
      max: 200,
      allowZero: true,
    });
    return {
      type: 'cardio',
      group: 'cardio',
      exerciseId,
      exercise,
      sets: 1,
      durationMinutes,
      distance: distance || null,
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

  return {
    type: 'strength',
    group,
    exerciseId,
    exercise,
    sets: 1,
    reps,
    repsPerSet: reps,
    weight,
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
  const fields: Array<keyof MeasurementLog> = [
    'chest',
    'arms',
    'waist',
    'hips',
    'thighs',
    'calves',
    'neck',
    'weight',
  ];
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
