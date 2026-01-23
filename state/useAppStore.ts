import { create } from 'zustand';

import type { AppData, CustomExercise, MeasurementLog, User, WorkoutLog } from '@/core/models';
import {
  addOrMergeWorkoutLog,
  createUser as storageCreateUser,
  getCurrentUser as storageGetCurrentUser,
  getDefaultData,
  loadData,
  migrateData,
  resetData,
  saveData,
  setCurrentUser as storageSetCurrentUser,
  updateSettings as storageUpdateSettings,
  upsertMeasurementLog,
} from '@/storage/storage';
import { normalizeMeasurementEntry, normalizeWorkoutLog, sanitizeText } from '@/core/validation';
import { generateId } from '@/core/ids';

type StoreState = {
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  data: AppData;
  hydrate: () => Promise<void>;
  persist: () => Promise<void>;
  reset: () => Promise<void>;
  exportData: () => Promise<string>;
  importData: (json: string) => Promise<void>;
  createUser: (name: string, extras?: Partial<User>) => Promise<void>;
  selectUser: (userId: string) => Promise<void>;
  addWorkoutLog: (log: WorkoutLog) => Promise<void>;
  deleteWorkoutLog: (date: string) => Promise<void>;
  updateWorkoutLog: (date: string, log: WorkoutLog) => Promise<void>;
  upsertMeasurement: (entry: MeasurementLog) => Promise<void>;
  deleteMeasurement: (date: string) => Promise<void>;
  updateMeasurement: (date: string, patch: Partial<MeasurementLog>) => Promise<void>;
  updateSettings: (updates: Partial<AppData['settings']>) => Promise<void>;
  updateCurrentUser: (partial: Partial<User>) => Promise<void>;
  addCustomExercise: (exercise: { groupKey: string; name: string }) => Promise<CustomExercise | null>;
  updateCustomExercise: (exerciseId: string, patch: { name?: string }) => Promise<void>;
  deleteCustomExercise: (exerciseId: string) => Promise<void>;
  toggleFavoriteExercise: (exerciseId: string) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  listUsers: () => User[];
};

const emptyData = getDefaultData();

export const useAppStore = create<StoreState>((set, get) => ({
  hydrated: false,
  loading: false,
  error: null,
  data: emptyData,
  hydrate: async () => {
    if (get().hydrated || get().loading) return;
    set({ loading: true, error: null });
    try {
      let data = await loadData();
      if (!data.currentUserId || !data.users[data.currentUserId]) {
        const userIds = Object.keys(data.users || {});
        if (userIds.length) {
          data = storageSetCurrentUser(data, userIds[0]);
          await saveData(data);
        }
      }
      if (__DEV__) {
        const counts = getEntryCounts(data);
        console.debug(
          `[AlphaForm] hydrate complete: ${counts.workouts} workouts, ${counts.measurements} measurements`,
        );
      }
      set({ data, hydrated: true, loading: false });
    } catch (error) {
      console.error('Failed to hydrate store:', error);
      set({ hydrated: true, loading: false, error: 'Failed to load data' });
    }
  },
  persist: async () => {
    const { data } = get();
    await saveData(data);
  },
  reset: async () => {
    await resetData();
    const data = getDefaultData();
    await saveData(data);
    set({ data, hydrated: true, loading: false, error: null });
  },
  exportData: async () => {
    const { data } = get();
    return JSON.stringify(data);
  },
  importData: async (json) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error('Invalid JSON');
    }
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid data format');
    }
    const nextData = migrateData(parsed);
    await saveData(nextData);
    set({ data: nextData });
  },
  createUser: async (name, extras) => {
    const { data } = get();
    const created = storageCreateUser(data, name, extras);
    await saveData(created.data);
    set({ data: created.data });
  },
  selectUser: async (userId) => {
    const { data } = get();
    const nextData = storageSetCurrentUser(data, userId);
    await saveData(nextData);
    set({ data: nextData });
  },
  addWorkoutLog: async (log) => {
    const { data } = get();
    const nextData = addOrMergeWorkoutLog(data, log);
    await saveData(nextData);
    set({ data: nextData });
  },
  deleteWorkoutLog: async (date) => {
    const { data } = get();
    const user = storageGetCurrentUser(data);
    if (!user) return;
    const logs = user.logs.filter((entry) => entry.date !== date);
    const nextData: AppData = {
      ...data,
      users: {
        ...data.users,
        [user.id]: { ...user, logs },
      },
    };
    await saveData(nextData);
    set({ data: nextData });
  },
  updateWorkoutLog: async (date, log) => {
    const { data } = get();
    const user = storageGetCurrentUser(data);
    if (!user) return;
    const normalized = normalizeWorkoutLog(log);
    const filtered = user.logs.filter((entry) => entry.date !== date);
    const nextLogs = [...filtered, normalized].sort((a, b) => (a.date > b.date ? 1 : -1));
    const nextData: AppData = {
      ...data,
      users: {
        ...data.users,
        [user.id]: { ...user, logs: nextLogs },
      },
    };
    await saveData(nextData);
    set({ data: nextData });
  },
  upsertMeasurement: async (entry) => {
    const { data } = get();
    const nextData = upsertMeasurementLog(data, entry);
    await saveData(nextData);
    set({ data: nextData });
  },
  deleteMeasurement: async (date) => {
    const { data } = get();
    const user = storageGetCurrentUser(data);
    if (!user) return;
    const measurementLogs = user.measurementLogs.filter((entry) => entry.date !== date);
    const nextData: AppData = {
      ...data,
      users: {
        ...data.users,
        [user.id]: { ...user, measurementLogs },
      },
    };
    await saveData(nextData);
    set({ data: nextData });
  },
  updateMeasurement: async (date, patch) => {
    const { data } = get();
    const user = storageGetCurrentUser(data);
    if (!user) return;
    const existing = user.measurementLogs.find((entry) => entry.date === date);
    if (!existing) return;
    const normalized = normalizeMeasurementEntry({ ...existing, ...patch, date });
    const nextLogs = user.measurementLogs.map((entry) =>
      entry.date === date ? normalized : entry,
    );
    const nextData: AppData = {
      ...data,
      users: {
        ...data.users,
        [user.id]: { ...user, measurementLogs: nextLogs },
      },
    };
    await saveData(nextData);
    set({ data: nextData });
  },
  updateSettings: async (updates) => {
    const { data } = get();
    const nextData = storageUpdateSettings(data, updates);
    await saveData(nextData);
    set({ data: nextData });
  },
  updateCurrentUser: async (partial) => {
    const { data } = get();
    const user = storageGetCurrentUser(data);
    if (!user) return;
    const nextUser: User = { ...user, ...partial };
    const nextData: AppData = {
      ...data,
      users: {
        ...data.users,
        [nextUser.id]: nextUser,
      },
    };
    await saveData(nextData);
    set({ data: nextData });
  },
  addCustomExercise: async ({ groupKey, name }) => {
    const { data } = get();
    const user = storageGetCurrentUser(data);
    if (!user) return null;
    const safeName = sanitizeText(name, 80);
    if (!safeName) return null;
    const safeGroup = sanitizeText(groupKey, 20).toLowerCase() || 'chest';
    const customExercises = Array.isArray(user.customExercises) ? [...user.customExercises] : [];
    const created: CustomExercise = {
      id: generateId('exercise'),
      groupKey: safeGroup,
      name: safeName,
      createdAt: new Date().toISOString(),
    };
    const nextUser: User = { ...user, customExercises: [...customExercises, created] };
    const nextData: AppData = {
      ...data,
      users: {
        ...data.users,
        [nextUser.id]: nextUser,
      },
    };
    await saveData(nextData);
    set({ data: nextData });
    return created;
  },
  updateCustomExercise: async (exerciseId, patch) => {
    const { data } = get();
    const user = storageGetCurrentUser(data);
    if (!user || !Array.isArray(user.customExercises)) return;
    const name =
      typeof patch.name === 'string' ? sanitizeText(patch.name, 80) : undefined;
    const nextExercises = user.customExercises.map((exercise) =>
      exercise.id === exerciseId
        ? {
            ...exercise,
            name: name && name.trim() ? name : exercise.name,
          }
        : exercise,
    );
    const nextUser: User = { ...user, customExercises: nextExercises };
    const nextData: AppData = {
      ...data,
      users: {
        ...data.users,
        [nextUser.id]: nextUser,
      },
    };
    await saveData(nextData);
    set({ data: nextData });
  },
  deleteCustomExercise: async (exerciseId) => {
    const { data } = get();
    const user = storageGetCurrentUser(data);
    if (!user || !Array.isArray(user.customExercises)) return;
    const nextExercises = user.customExercises.filter((exercise) => exercise.id !== exerciseId);
    const nextUser: User = { ...user, customExercises: nextExercises };
    const nextData: AppData = {
      ...data,
      users: {
        ...data.users,
        [nextUser.id]: nextUser,
      },
    };
    await saveData(nextData);
    set({ data: nextData });
  },
  toggleFavoriteExercise: async (exerciseId) => {
    const { data } = get();
    const user = storageGetCurrentUser(data);
    if (!user) return;
    const current = Array.isArray(user.favoriteExerciseIds) ? [...user.favoriteExerciseIds] : [];
    const exists = current.includes(exerciseId);
    const nextFavorites = exists ? current.filter((id) => id !== exerciseId) : [...current, exerciseId];
    const nextUser: User = { ...user, favoriteExerciseIds: nextFavorites };
    const nextData: AppData = {
      ...data,
      users: {
        ...data.users,
        [nextUser.id]: nextUser,
      },
    };
    await saveData(nextData);
    set({ data: nextData });
  },
  deleteUser: async (userId) => {
    const { data } = get();
    if (!data.users[userId]) return;
    const nextUsers = { ...data.users };
    delete nextUsers[userId];
    const remainingIds = Object.keys(nextUsers);
    const nextData: AppData = {
      ...data,
      users: nextUsers,
      currentUserId: remainingIds.length ? remainingIds[0] : null,
    };
    await saveData(nextData);
    set({ data: nextData });
  },
  listUsers: () => {
    const { data } = get();
    return Object.values(data.users || {});
  },
}));

export function useCurrentUser(): User | null {
  return useAppStore((state) => storageGetCurrentUser(state.data));
}

export function useCurrentUserId(): string | null {
  return useAppStore((state) => state.data.currentUserId);
}

function getEntryCounts(data: AppData): { workouts: number; measurements: number } {
  const users = Object.values(data.users || {});
  const workouts = users.reduce((sum, user) => sum + (user.logs?.length || 0), 0);
  const measurements = users.reduce((sum, user) => sum + (user.measurementLogs?.length || 0), 0);
  return { workouts, measurements };
}
