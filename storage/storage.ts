import AsyncStorage from '@react-native-async-storage/async-storage';

import type {
  AppData,
  CustomExercise,
  MeasurementLog,
  ScheduleItem,
  User,
  WorkoutLog,
  WorkoutTemplate,
} from '@/core/models';
import {
  normalizeMeasurementEntry,
  normalizeWorkoutLog,
  normalizeWorkset,
  sanitizeText,
  toNumberSafe,
} from '@/core/validation';
import { isISODateString, sortByDateDesc } from '@/core/date';
import { generateId } from '@/core/ids';

export const STORAGE_KEY = 'ALPHAFORM_V1';
export const CURRENT_VERSION = '1';

export function getDefaultData(): AppData {
  return {
    version: CURRENT_VERSION,
    users: {},
    currentUserId: null,
    settings: {
      units: 'imperial',
      dateFormat: 'pretty',
      weightPrecision: 1,
      measurementUnit: 'in',
      highContrast: false,
      textScale: 'normal',
      language: 'en',
      streakRemindersEnabled: true,
      weeklySummaryEnabled: true,
      weeklySummaryDay: 0,
      weeklySummaryTime: '18:00',
      emailNotificationsEnabled: false,
      calendarExportsEnabled: false,
      reminders: {
        enabled: false,
        time: '18:00',
      },
    },
  };
}

export async function loadData(): Promise<AppData> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return getDefaultData();
  try {
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || typeof parsed !== 'object') {
      return getDefaultData();
    }
    return migrateData(parsed);
  } catch (error) {
    console.error('Error reading storage, resetting:', error);
    return getDefaultData();
  }
}

export async function saveData(data: AppData): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving to storage:', error);
  }
}

export async function resetData(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error resetting storage:', error);
  }
}

export function updateSettings(
  data: AppData,
  updates: Partial<AppData['settings']>,
): AppData {
  return {
    ...data,
    settings: { ...data.settings, ...updates },
  };
}

export function migrateData(data: any): AppData {
  const defaults = getDefaultData();
  const parsed = data && typeof data === 'object' ? data : {};

  const users = sanitizeUsers(parsed.users);
  const currentUserId = typeof parsed.currentUserId === 'string' ? parsed.currentUserId : null;
  const settings = {
    ...defaults.settings,
    ...(parsed.settings || {}),
    reminders: {
      ...defaults.settings.reminders,
      ...(parsed.settings?.reminders || {}),
    },
    streakRemindersEnabled: parsed.settings?.streakRemindersEnabled ?? defaults.settings.streakRemindersEnabled,
    weeklySummaryEnabled: parsed.settings?.weeklySummaryEnabled ?? defaults.settings.weeklySummaryEnabled,
    weeklySummaryDay: typeof parsed.settings?.weeklySummaryDay === 'number'
      ? parsed.settings.weeklySummaryDay
      : defaults.settings.weeklySummaryDay,
    weeklySummaryTime: typeof parsed.settings?.weeklySummaryTime === 'string'
      ? parsed.settings.weeklySummaryTime
      : defaults.settings.weeklySummaryTime,
    emailNotificationsEnabled:
      parsed.settings?.emailNotificationsEnabled ?? defaults.settings.emailNotificationsEnabled,
    calendarExportsEnabled:
      parsed.settings?.calendarExportsEnabled ?? defaults.settings.calendarExportsEnabled,
    highContrast: !!parsed.settings?.highContrast,
    textScale: parsed.settings?.textScale === 'large' ? 'large' : 'normal',
    language: typeof parsed.settings?.language === 'string' ? parsed.settings.language : 'en',
  };

  const sanitized: AppData = {
    version: CURRENT_VERSION,
    users,
    currentUserId: currentUserId && users[currentUserId] ? currentUserId : null,
    settings,
  };

  if (!sanitized.currentUserId) {
    const firstUserId = Object.keys(users)[0];
    sanitized.currentUserId = firstUserId || null;
  }

  return sanitized;
}

export function createUser(
  data: AppData,
  name: string,
  extras: Partial<User> = {},
): { data: AppData; userId: string } {
  const id = generateId('user');
  const units = extras.units || data.settings.units || 'imperial';
  const experienceLevel =
    extras.experienceLevel === 'intermediate' || extras.experienceLevel === 'advanced'
      ? extras.experienceLevel
      : 'beginner';
  const goalType =
    extras.goalType && typeof extras.goalType === 'string'
      ? extras.goalType
      : extras.goalMode === 'gain'
        ? 'muscle_gain'
        : 'fat_loss';
  let startWeight = toNumberSafe(extras.startWeight, { min: 1, max: 2000 });
  let goalWeight = toNumberSafe(extras.goalWeight, { min: 1, max: 2000 });
  let waist = toNumberSafe(extras.waist, { min: 1, max: 200 });
  let neck = toNumberSafe(extras.neck, { min: 1, max: 200 });
  let hips = toNumberSafe(extras.hips, { min: 1, max: 200 });
  const bodyFat = toNumberSafe(extras.bodyFat, { min: 2, max: 60 });
  const schedules = Array.isArray(extras.schedules) ? extras.schedules : [];
  const workoutTemplates = Array.isArray(extras.workoutTemplates) ? extras.workoutTemplates : [];
  const workoutTemplateOrder = Array.isArray(extras.workoutTemplateOrder)
    ? extras.workoutTemplateOrder
    : [];
  const hiddenTemplateIds = Array.isArray(extras.hiddenTemplateIds) ? extras.hiddenTemplateIds : [];
  const customExercises = Array.isArray(extras.customExercises) ? extras.customExercises : [];
  const favoriteExerciseIds = Array.isArray(extras.favoriteExerciseIds)
    ? Array.from(new Set(extras.favoriteExerciseIds.filter((id) => typeof id === 'string')))
    : [];

  if (units === 'metric') {
    if (typeof startWeight === 'number') startWeight = Number((startWeight / 0.45359237).toFixed(4));
    if (typeof goalWeight === 'number') goalWeight = Number((goalWeight / 0.45359237).toFixed(4));
    if (typeof waist === 'number') waist = Number((waist / 2.54).toFixed(2));
    if (typeof neck === 'number') neck = Number((neck / 2.54).toFixed(2));
    if (typeof hips === 'number') hips = Number((hips / 2.54).toFixed(2));
  }

  const user: User = {
    id,
    name: sanitizeText(name, 50) || 'Unnamed',
    createdAt: extras.createdAt || new Date().toISOString(),
    age: toNumberSafe(extras.age, { min: 5, max: 120, allowZero: false }),
    heightFeet: toNumberSafe(extras.heightFeet, { min: 2, max: 9, allowZero: false }),
    heightInches: toNumberSafe(extras.heightInches, { min: 0, max: 11, allowZero: true }),
    startWeight,
    goalWeight,
    waist,
    neck,
    hips,
    gender: extras.gender || '',
    units,
    goalMode: extras.goalMode || 'lose',
    goalType,
    bodyFat: typeof bodyFat === 'number' ? bodyFat : null,
    experienceLevel,
    preferredPlanId: extras.preferredPlanId,
    logs: [],
    measurementLogs: [],
    schedules,
    workoutTemplates,
    workoutTemplateOrder,
    hiddenTemplateIds,
    customExercises,
    favoriteExerciseIds,
  };

  const nextUsers = { ...data.users, [id]: user };
  const nextData: AppData = {
    ...data,
    users: nextUsers,
    currentUserId: id,
  };

  return { data: nextData, userId: id };
}

export function setCurrentUser(data: AppData, userId: string): AppData {
  if (!data.users[userId]) return data;
  return {
    ...data,
    currentUserId: userId,
  };
}

export function getCurrentUser(data: AppData): User | null {
  if (!data.currentUserId) return null;
  return data.users[data.currentUserId] || null;
}

export function addOrMergeWorkoutLog(data: AppData, log: WorkoutLog): AppData {
  const normalizedLog = normalizeWorkoutLog(log);
  if (!normalizedLog.worksets.length || !isISODateString(normalizedLog.date)) {
    return data;
  }

  const user = getCurrentUser(data);
  if (!user) return data;

  const logs = Array.isArray(user.logs) ? [...user.logs] : [];
  const existingIndex = logs.findIndex((entry) => entry.date === normalizedLog.date);

  if (existingIndex >= 0) {
    const existing = logs[existingIndex];
    const existingWorksets = Array.isArray(existing.worksets) ? existing.worksets : [];
    const merged: WorkoutLog = {
      date: normalizedLog.date,
      name: normalizedLog.name || existing.name,
      bodyWeight:
        typeof normalizedLog.bodyWeight === 'number'
          ? normalizedLog.bodyWeight
          : existing.bodyWeight ?? null,
      worksets: [...existingWorksets, ...normalizedLog.worksets],
    };
    logs[existingIndex] = merged;
  } else {
    logs.push(normalizedLog);
  }

  const sortedLogs = sortByDateDesc(logs);

  return updateCurrentUser(data, {
    ...user,
    logs: sortedLogs,
  });
}

export function upsertMeasurementLog(data: AppData, entry: MeasurementLog): AppData {
  const normalized = normalizeMeasurementEntry(entry);
  if (!isISODateString(normalized.date)) return data;
  if (!hasMeasurementValues(normalized)) return data;

  const user = getCurrentUser(data);
  if (!user) return data;

  const logs = Array.isArray(user.measurementLogs) ? [...user.measurementLogs] : [];
  const existingIndex = logs.findIndex((item) => item.date === normalized.date);

  if (existingIndex >= 0) {
    logs[existingIndex] = { ...logs[existingIndex], ...normalized };
  } else {
    logs.push(normalized);
  }

  const sortedLogs = sortByDateDesc(logs);

  return updateCurrentUser(data, {
    ...user,
    measurementLogs: sortedLogs,
  });
}

function sanitizeUsers(input: any): Record<string, User> {
  const users: Record<string, User> = {};
  if (!input || typeof input !== 'object') return users;

  Object.keys(input).forEach((id) => {
    const raw = input[id] || {};
    const user: User = {
      id: typeof raw.id === 'string' ? raw.id : id,
      name: sanitizeText(raw.name, 50) || 'Unnamed',
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
      age: toNumberSafe(raw.age, { min: 5, max: 120, allowZero: false }),
      heightFeet: toNumberSafe(raw.heightFeet, { min: 2, max: 9, allowZero: false }),
      heightInches: toNumberSafe(raw.heightInches, { min: 0, max: 11, allowZero: true }),
      startWeight: toNumberSafe(raw.startWeight, { min: 1, max: 2000 }),
      goalWeight: toNumberSafe(raw.goalWeight, { min: 1, max: 2000 }),
      waist: toNumberSafe(raw.waist, { min: 1, max: 200 }),
      neck: toNumberSafe(raw.neck, { min: 1, max: 200 }),
      hips: toNumberSafe(raw.hips, { min: 1, max: 200 }),
      gender: raw.gender || '',
      units: raw.units || 'imperial',
      goalMode: raw.goalMode || 'lose',
      goalType: raw.goalType || '',
      bodyFat: typeof raw.bodyFat === 'number' ? raw.bodyFat : null,
      logs: Array.isArray(raw.logs)
        ? sortByDateDesc(
            raw.logs
              .filter((log: WorkoutLog) => isISODateString(log?.date))
              .map((log: WorkoutLog) => normalizeWorkoutLog(log))
              .filter((log: WorkoutLog) => log.worksets.length > 0),
          )
        : [],
      measurementLogs: Array.isArray(raw.measurementLogs)
        ? sortByDateDesc(
            raw.measurementLogs
              .filter((entry: MeasurementLog) => isISODateString(entry?.date))
              .map((entry: MeasurementLog) => normalizeMeasurementEntry(entry))
              .filter((entry: MeasurementLog) => hasMeasurementValues(entry)),
          )
        : [],
      schedules: Array.isArray(raw.schedules)
        ? raw.schedules.map((schedule: ScheduleItem) => sanitizeSchedule(schedule))
        : [],
      workoutTemplates: Array.isArray(raw.workoutTemplates)
        ? raw.workoutTemplates
            .map((template: WorkoutTemplate) => {
              const worksets = Array.isArray(template.worksets)
                ? template.worksets.map((ws) => normalizeWorkset(ws))
                : [];
              return {
                id: typeof template.id === 'string' ? template.id : generateId('template'),
                name: sanitizeText(template.name, 50) || 'Template',
                worksets,
                createdAt: typeof template.createdAt === 'string' ? template.createdAt : undefined,
              };
            })
            .filter((template: WorkoutTemplate) => template.worksets.length > 0)
        : [],
      workoutTemplateOrder: Array.isArray(raw.workoutTemplateOrder)
        ? raw.workoutTemplateOrder.filter((id: string) => typeof id === 'string')
        : [],
      hiddenTemplateIds: Array.isArray(raw.hiddenTemplateIds)
        ? raw.hiddenTemplateIds.filter((id: string) => typeof id === 'string')
        : [],
      customExercises: sanitizeCustomExercises(raw.customExercises),
      favoriteExerciseIds: Array.isArray(raw.favoriteExerciseIds)
        ? Array.from(
            new Set(
              raw.favoriteExerciseIds.filter(
                (id: unknown): id is string => typeof id === 'string' && !!id,
              ),
            ),
          )
        : [],
    };
    users[user.id] = user;
  });

  return users;
}

function updateCurrentUser(data: AppData, user: User): AppData {
  const userId = user.id;
  const users = {
    ...data.users,
    [userId]: user,
  };
  return {
    ...data,
    users,
    currentUserId: userId,
  };
}

function sanitizeSchedule(raw: ScheduleItem): ScheduleItem {
  const id = typeof raw?.id === 'string' ? raw.id : generateId('schedule');
  const weekday = typeof raw?.weekday === 'number' ? raw.weekday : undefined;
  const dates = Array.isArray(raw?.dates)
    ? raw.dates.filter((date) => typeof date === 'string' && isISODateString(date))
    : [];
  const days = Array.isArray(raw?.days)
    ? raw.days.filter((day) => typeof day === 'number' && day >= 0 && day <= 6)
    : weekday !== undefined
      ? [weekday]
      : [];
  return {
    id,
    days,
    dates,
    weekday: days.length === 1 ? days[0] : weekday,
    templateId: typeof raw?.templateId === 'string' ? raw.templateId : undefined,
    name: typeof raw?.name === 'string' ? raw.name : undefined,
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : undefined,
    repeat: raw?.repeat === 'multi' || raw?.repeat === 'weekly' ? raw.repeat : undefined,
  };
}

function sanitizeCustomExercises(input: any): CustomExercise[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  return input
    .map((raw) => {
      const id = typeof raw?.id === 'string' ? raw.id : generateId('exercise');
      const name = sanitizeText(raw?.name, 80) || 'Custom exercise';
      const groupKey = sanitizeText(raw?.groupKey, 20).toLowerCase() || 'chest';
      const createdAt = typeof raw?.createdAt === 'string' ? raw.createdAt : undefined;
      return { id, name, groupKey, createdAt };
    })
    .filter((exercise) => {
      if (!exercise.id || seen.has(exercise.id)) return false;
      seen.add(exercise.id);
      return true;
    });
}

function hasMeasurementValues(entry: MeasurementLog): boolean {
  const keys: (keyof MeasurementLog)[] = [
    'chest',
    'arms',
    'waist',
    'hips',
    'thighs',
    'calves',
    'neck',
    'weight',
  ];
  return keys.some((key) => {
    const val = entry[key];
    return typeof val === 'number' && !Number.isNaN(val) && val > 0;
  });
}
