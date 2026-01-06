import { create } from 'zustand';

import type { AppData, AppSettings, MeasurementEntry, UserProfile, WorkoutLog } from '@/core/types';
import {
  addLogToUser,
  createUser,
  deleteLogFromUser,
  deleteMeasurementLog,
  getCurrentUser,
  loadData,
  saveData,
  setCurrentUser,
  upsertMeasurementLog,
  updateAppSettings,
} from '@/storage/storage';

type StoreState = {
  data: AppData;
  initialized: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  ensureCurrentUser: () => Promise<void>;
  getCurrentUser: () => UserProfile | null;
  setCurrentUser: (userId: string) => Promise<void>;
  addWorkoutLog: (log: WorkoutLog) => Promise<void>;
  deleteWorkoutLog: (date: string) => Promise<void>;
  upsertMeasurement: (entry: MeasurementEntry) => Promise<void>;
  deleteMeasurement: (date: string) => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
};

const emptyData: AppData = {
  version: 1,
  users: {},
  currentUserId: null,
  settings: {
    units: 'imperial',
    dateFormat: 'pretty',
    weightPrecision: 1,
    measurementUnit: 'in',
  },
};

export const useAppStore = create<StoreState>((set, get) => ({
  data: emptyData,
  initialized: false,
  error: null,
  initialize: async () => {
    if (get().initialized) return;
    try {
      const data = await loadData();
      set({ data, initialized: true, error: null });
    } catch (error) {
      console.error('Failed to initialize store:', error);
      set({ initialized: true, error: 'Failed to load data' });
    }
  },
  ensureCurrentUser: async () => {
    const { data } = get();
    if (data.currentUserId && data.users[data.currentUserId]) return;

    const userIds = Object.keys(data.users || {});
    if (userIds.length) {
      data.currentUserId = userIds[0];
      await saveData(data);
      set({ data: { ...data } });
      return;
    }

    await createUser(data, { name: 'User', units: data.settings.units });
    set({ data: { ...data } });
  },
  getCurrentUser: () => {
    return getCurrentUser(get().data);
  },
  setCurrentUser: async (userId) => {
    const { data } = get();
    await setCurrentUser(data, userId);
    set({ data: { ...data } });
  },
  addWorkoutLog: async (log) => {
    const { data } = get();
    const user = getCurrentUser(data);
    if (!user) return;
    await addLogToUser(data, user.id, log);
    set({ data: { ...data } });
  },
  deleteWorkoutLog: async (date) => {
    const { data } = get();
    const user = getCurrentUser(data);
    if (!user) return;
    await deleteLogFromUser(data, user.id, date);
    set({ data: { ...data } });
  },
  upsertMeasurement: async (entry) => {
    const { data } = get();
    const user = getCurrentUser(data);
    if (!user) return;
    await upsertMeasurementLog(data, user.id, entry);
    set({ data: { ...data } });
  },
  deleteMeasurement: async (date) => {
    const { data } = get();
    const user = getCurrentUser(data);
    if (!user) return;
    await deleteMeasurementLog(data, user.id, date);
    set({ data: { ...data } });
  },
  updateSettings: async (updates) => {
    const { data } = get();
    await updateAppSettings(data, updates);
    set({ data: { ...data } });
  },
}));
