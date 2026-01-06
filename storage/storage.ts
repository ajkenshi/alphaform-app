import AsyncStorage from '@react-native-async-storage/async-storage';

import { generateId } from '@/core/ids';
import type { AppData, AppSettings, MeasurementEntry, UserProfile, WorkoutLog } from '@/core/types';
import { isValidDateString, normalizeMeasurementEntry, sanitizeText, toNumberSafe } from '@/core/validation';

export const STORAGE_KEY = 'ALPHAFORM_V1';
const STORAGE_VERSION = 1;

function getDefaultData(): AppData {
  return {
    version: STORAGE_VERSION,
    users: {},
    currentUserId: null,
    settings: {
      units: 'imperial',
      dateFormat: 'pretty',
      weightPrecision: 1,
      measurementUnit: 'in',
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

export async function createUser(
  data: AppData,
  values: Partial<UserProfile>,
): Promise<string> {
  const id = generateId('user');

  const units = values.units || 'imperial';
  let startWeight = toNumberSafe(values.startWeight, { min: 1, max: 2000 });
  let goalWeight = toNumberSafe(values.goalWeight, { min: 1, max: 2000 });
  let waist = toNumberSafe(values.waist, { min: 1, max: 200 });
  let neck = toNumberSafe(values.neck, { min: 1, max: 200 });
  let hips = toNumberSafe(values.hips, { min: 1, max: 200 });

  if (units === 'metric') {
    if (typeof startWeight === 'number') startWeight = Number((startWeight / 0.45359237).toFixed(4));
    if (typeof goalWeight === 'number') goalWeight = Number((goalWeight / 0.45359237).toFixed(4));
    if (typeof waist === 'number') waist = Number((waist / 2.54).toFixed(2));
    if (typeof neck === 'number') neck = Number((neck / 2.54).toFixed(2));
    if (typeof hips === 'number') hips = Number((hips / 2.54).toFixed(2));
  }

  const user: UserProfile = {
    id,
    name: sanitizeText(values.name, 50) || 'Unnamed',
    age: toNumberSafe(values.age, { min: 5, max: 120, allowZero: false }),
    heightFeet: toNumberSafe(values.heightFeet, { min: 2, max: 9, allowZero: false }),
    heightInches: toNumberSafe(values.heightInches, { min: 0, max: 11, allowZero: true }),
    startWeight,
    goalWeight,
    waist,
    neck,
    hips,
    gender: values.gender || '',
    units,
    goalMode: values.goalMode || 'lose',
    goalType: values.goalType || '',
    bodyFat: typeof values.bodyFat === 'number' ? values.bodyFat : null,
    logs: [],
    measurementLogs: [],
    schedules: [],
    workoutTemplates: [],
  };

  data.users[id] = user;
  data.currentUserId = id;
  await saveData(data);
  return id;
}

export function getCurrentUser(data: AppData): UserProfile | null {
  if (!data.currentUserId) return null;
  return data.users[data.currentUserId] || null;
}

export async function setCurrentUser(data: AppData, userId: string): Promise<void> {
  if (!data.users[userId]) return;
  data.currentUserId = userId;
  await saveData(data);
}

export async function addLogToUser(
  data: AppData,
  userId: string,
  log: WorkoutLog,
): Promise<void> {
  const user = data.users[userId];
  if (!user) return;

  user.logs = user.logs || [];
  user.measurementLogs = user.measurementLogs || [];

  if (!log || !isValidDateString(log.date)) {
    console.warn('addLogToUser called without a valid date:', log);
    return;
  }

  const newWorksets = Array.isArray(log.worksets) ? log.worksets : [];
  const incomingName = sanitizeText(log?.name, 50);

  const existingIndex = user.logs.findIndex((entry) => entry.date === log.date);

  if (existingIndex >= 0) {
    const existing = user.logs[existingIndex];
    const existingWorksets = Array.isArray(existing.worksets) ? existing.worksets : [];
    const merged: WorkoutLog = {
      ...existing,
      name: incomingName || existing.name || '',
      weight:
        typeof log.weight === 'number' && !Number.isNaN(log.weight)
          ? log.weight
          : existing.weight ?? null,
      worksets: [...existingWorksets, ...newWorksets],
    };
    user.logs[existingIndex] = merged;
  } else {
    user.logs.push({
      date: log.date,
      name: incomingName || '',
      weight: typeof log.weight === 'number' && !Number.isNaN(log.weight) ? log.weight : null,
      worksets: newWorksets,
    });
  }

  user.logs.sort((a, b) => (a.date > b.date ? 1 : -1));
  await saveData(data);
}

export async function deleteLogFromUser(
  data: AppData,
  userId: string,
  date: string,
): Promise<void> {
  const user = data.users[userId];
  if (!user || !Array.isArray(user.logs)) return;
  user.logs = user.logs.filter((entry) => entry.date !== date);
  await saveData(data);
}

export async function upsertMeasurementLog(
  data: AppData,
  userId: string,
  entry: MeasurementEntry,
): Promise<void> {
  const user = data.users[userId];
  if (!user || !isValidDateString(entry?.date)) return;

  const normalized = normalizeMeasurementEntry(entry);
  if (!normalized) return;

  user.measurementLogs = user.measurementLogs || [];
  const idx = user.measurementLogs.findIndex((m) => m.date === normalized.date);

  if (idx >= 0) {
    user.measurementLogs[idx] = { ...user.measurementLogs[idx], ...normalized };
  } else {
    user.measurementLogs.push(normalized);
  }

  user.measurementLogs.sort((a, b) => (a.date > b.date ? 1 : -1));
  await saveData(data);
}

export async function deleteMeasurementLog(
  data: AppData,
  userId: string,
  date: string,
): Promise<void> {
  const user = data.users[userId];
  if (!user || !Array.isArray(user.measurementLogs)) return;
  user.measurementLogs = user.measurementLogs.filter((entry) => entry.date !== date);
  await saveData(data);
}

export function getUsersList(data: AppData): UserProfile[] {
  return Object.values(data.users);
}

export function getAppSettings(data: AppData): AppSettings {
  return data?.settings || getDefaultData().settings;
}

export async function updateAppSettings(
  data: AppData,
  updates: Partial<AppSettings>,
): Promise<AppSettings> {
  data.settings = { ...(data.settings || {}), ...updates };
  await saveData(data);
  return data.settings;
}

export async function deleteUser(
  data: AppData,
  userId: string,
): Promise<UserProfile | null> {
  if (!data || !data.users || !data.users[userId]) return null;
  const deleted = data.users[userId];
  delete data.users[userId];

  const remaining = Object.keys(data.users || {});
  data.currentUserId = remaining.length ? remaining[0] : null;

  await saveData(data);
  return deleted;
}

export async function restoreUser(
  data: AppData,
  userObj: UserProfile,
): Promise<UserProfile | null> {
  if (!data || !userObj || !userObj.id) return null;
  data.users = data.users || {};
  data.users[userObj.id] = userObj;
  data.currentUserId = userObj.id;
  await saveData(data);
  return userObj;
}

export async function repairData(data: AppData): Promise<AppData> {
  const migrated = migrateData(data || getDefaultData());
  await saveData(migrated);
  return migrated;
}

function migrateData(parsed: AppData): AppData {
  const defaults = getDefaultData();
  const data: AppData = {
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    users: parsed.users || {},
    currentUserId: parsed.currentUserId || null,
    settings: { ...defaults.settings, ...(parsed.settings || {}) },
  };

  const userIds = Object.keys(data.users || {});
  userIds.forEach((id) => {
    const user = data.users[id] || ({} as UserProfile);
    user.name = sanitizeText(user.name, 50) || 'Unnamed';
    user.age = toNumberSafe(user.age, { min: 5, max: 120, allowZero: false });
    user.heightFeet = toNumberSafe(user.heightFeet, { min: 2, max: 9, allowZero: false });
    user.heightInches = toNumberSafe(user.heightInches, { min: 0, max: 11, allowZero: true });
    user.startWeight = toNumberSafe(user.startWeight, { min: 1, max: 2000 });
    user.goalWeight = toNumberSafe(user.goalWeight, { min: 1, max: 2000 });
    user.waist = toNumberSafe(user.waist, { min: 1, max: 200 });
    user.neck = toNumberSafe(user.neck, { min: 1, max: 200 });
    user.hips = toNumberSafe(user.hips, { min: 1, max: 200 });
    user.logs = Array.isArray(user.logs)
      ? user.logs.filter((log) => isValidDateString(log?.date))
      : [];
    user.measurementLogs = Array.isArray(user.measurementLogs)
      ? user.measurementLogs
          .map((entry) => normalizeMeasurementEntry(entry))
          .filter((entry): entry is MeasurementEntry => Boolean(entry))
      : [];
    user.schedules = Array.isArray(user.schedules) ? user.schedules : [];
    user.workoutTemplates = Array.isArray(user.workoutTemplates) ? user.workoutTemplates : [];
    data.users[id] = user;
  });

  if (data.currentUserId && !data.users[data.currentUserId]) {
    data.currentUserId = userIds.length ? userIds[0] : null;
  }

  data.version = STORAGE_VERSION;
  return data;
}
