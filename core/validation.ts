import type { ExerciseLibrary, MeasurementEntry, Workset, WorkoutLog } from './types';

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

export function normalizeWorkset(raw: unknown, library: ExerciseLibrary): Workset | null {
  const group = (raw as { group?: unknown })?.group?.toString().toLowerCase() || '';
  const exerciseId = (raw as { exerciseId?: unknown })?.exerciseId?.toString() || '';
  if (!group || !exerciseId) return null;
  const groupDef = library?.[group];
  if (!groupDef || !Array.isArray(groupDef.exercises)) return null;
  const exerciseDef = groupDef.exercises.find((ex) => ex.id === exerciseId);
  if (!exerciseDef) return null;

  if (group === 'cardio') {
    const durationMinutes = toNumberSafe(
      (raw as { durationMinutes?: unknown; duration?: unknown })?.durationMinutes ??
        (raw as { duration?: unknown })?.duration,
      {
        min: 1,
        max: 600,
        allowZero: false,
      },
    );
    const distance = toNumberSafe((raw as { distance?: unknown })?.distance, {
      min: 0,
      max: 200,
      allowZero: true,
    });
    if (durationMinutes === null) return null;
    return {
      group: 'cardio',
      exerciseId,
      exercise: exerciseDef.name,
      sets: 1,
      durationMinutes,
      distance: distance || null,
    };
  }

  const reps = toNumberSafe(
    (raw as { repsPerSet?: unknown; reps?: unknown })?.repsPerSet ??
      (raw as { reps?: unknown })?.reps,
    { min: 1, max: 200, allowZero: false },
  );
  const weight = toNumberSafe((raw as { weight?: unknown })?.weight, {
    min: 0,
    max: 2000,
    allowZero: true,
  });
  if (reps === null || weight === null || weight <= 0) return null;

  return {
    group,
    exerciseId,
    exercise: exerciseDef.name,
    sets: 1,
    reps,
    repsPerSet: reps,
    weight,
  };
}

export function normalizeWorkoutLog(
  log: unknown,
  library: ExerciseLibrary,
): WorkoutLog | null {
  const date = (log as { date?: unknown })?.date?.toString() || '';
  if (!isValidDateString(date)) return null;

  const name = sanitizeText((log as { name?: unknown })?.name, 50);
  const worksets = Array.isArray((log as { worksets?: unknown })?.worksets)
    ? ((log as { worksets: Workset[] }).worksets as Workset[])
    : [];
  const normalized = worksets
    .map((ws) => normalizeWorkset(ws, library))
    .filter((ws): ws is Workset => Boolean(ws));
  if (!normalized.length) return null;

  return {
    date,
    name,
    weight:
      typeof (log as { weight?: unknown })?.weight === 'number'
        ? (log as { weight: number }).weight
        : null,
    worksets: normalized,
  };
}

export function normalizeMeasurementEntry(entry: unknown): MeasurementEntry | null {
  const date = (entry as { date?: unknown })?.date?.toString() || '';
  if (!isValidDateString(date)) return null;

  const fields: Array<keyof MeasurementEntry> = [
    'chest',
    'arms',
    'waist',
    'hips',
    'thighs',
    'calves',
    'neck',
    'weight',
  ];
  const normalized: MeasurementEntry = { date };
  let hasValue = false;

  fields.forEach((key) => {
    const val = toNumberSafe((entry as Record<string, unknown>)?.[key as string], {
      min: 0,
      max: 300,
      allowZero: true,
    });
    if (typeof val === 'number') {
      normalized[key] = val;
      if (val > 0) hasValue = true;
    }
  });

  return hasValue ? normalized : null;
}
