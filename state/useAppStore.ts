import { create } from 'zustand';

import type { AppData, MeasurementLog, User, WorkoutLog } from '@/core/models';
import {
  addOrMergeWorkoutLog,
  createUser as storageCreateUser,
  getCurrentUser as storageGetCurrentUser,
  getDefaultData,
  loadData,
  resetData,
  saveData,
  setCurrentUser as storageSetCurrentUser,
  upsertMeasurementLog,
} from '@/storage/storage';

type StoreState = {
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  data: AppData;
  hydrate: () => Promise<void>;
  persist: () => Promise<void>;
  reset: () => Promise<void>;
  createUser: (name: string, extras?: Partial<User>) => Promise<void>;
  selectUser: (userId: string) => Promise<void>;
  addWorkoutLog: (log: WorkoutLog) => Promise<void>;
  upsertMeasurement: (entry: MeasurementLog) => Promise<void>;
  deleteMeasurement: (date: string) => Promise<void>;
  updateSettings: (updates: Partial<AppData['settings']>) => Promise<void>;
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
        } else {
          const created = storageCreateUser(data, 'User', { units: data.settings.units });
          data = created.data;
        }
        await saveData(data);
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
  updateSettings: async (updates) => {
    const { data } = get();
    const nextData: AppData = {
      ...data,
      settings: { ...data.settings, ...updates },
    };
    await saveData(nextData);
    set({ data: nextData });
  },
}));

export function useCurrentUser(): { user: User | null; userId: string | null } {
  return useAppStore((state) => {
    const user = storageGetCurrentUser(state.data);
    return { user, userId: state.data.currentUserId };
  });
}

function getEntryCounts(data: AppData): { workouts: number; measurements: number } {
  const users = Object.values(data.users || {});
  const workouts = users.reduce((sum, user) => sum + (user.logs?.length || 0), 0);
  const measurements = users.reduce((sum, user) => sum + (user.measurementLogs?.length || 0), 0);
  return { workouts, measurements };
}
