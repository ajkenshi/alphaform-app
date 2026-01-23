export type ISODateString = string;
export type UserId = string;
export type ExerciseId = string;

export type AppVersion = '1' | '2' | string;

export type Units = 'imperial' | 'metric';
export type DateFormat = 'pretty' | 'us' | 'eu';
export type MeasurementUnit = 'in' | 'cm';
export type StrengthLoadType = 'weighted' | 'bodyweight' | 'assisted';

export interface ReminderSettings {
  enabled: boolean;
  time: string;
}

export interface AppSettings {
  units: Units;
  dateFormat: DateFormat;
  weightPrecision: number;
  measurementUnit: MeasurementUnit;
  reminders: ReminderSettings;
  highContrast?: boolean;
  textScale?: 'normal' | 'large';
  language?: string;
  streakRemindersEnabled?: boolean;
  weeklySummaryEnabled?: boolean;
  weeklySummaryDay?: number;
  weeklySummaryTime?: string;
  emailNotificationsEnabled?: boolean;
  calendarExportsEnabled?: boolean;
}

export interface WorksetStrength {
  type: 'strength';
  group: string;
  exerciseId: ExerciseId;
  exercise: string;
  sets: number;
  reps: number;
  repsPerSet: number;
  weight: number;
  loadType?: StrengthLoadType;
  addedWeight?: number;
  assistance?: number;
}

export interface WorksetCardio {
  type: 'cardio';
  group: 'cardio';
  exerciseId: ExerciseId;
  exercise: string;
  sets: number;
  durationMinutes: number;
  distance: number | null;
}

export type Workset = WorksetStrength | WorksetCardio;

export interface WorkoutLog {
  date: ISODateString;
  name?: string;
  bodyWeight?: number | null;
  worksets: Workset[];
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  worksets: Workset[];
  createdAt?: string;
}

export interface CustomExercise {
  id: ExerciseId;
  groupKey: string;
  name: string;
  createdAt?: string;
  mediaGif?: string;
  tips?: string[];
}

export interface MeasurementLog {
  date: ISODateString;
  chest?: number;
  arms?: number;
  waist?: number;
  hips?: number;
  thighs?: number;
  calves?: number;
  neck?: number;
  weight?: number;
}

export interface ScheduleItem {
  id: string;
  days?: number[];
  dates?: ISODateString[];
  weekday?: number;
  templateId?: string;
  name?: string;
  createdAt?: string;
  repeat?: 'multi' | 'weekly';
}

export interface User {
  id: UserId;
  name: string;
  createdAt?: string;
  age: number | null;
  heightFeet: number | null;
  heightInches: number | null;
  startWeight: number | null;
  goalWeight: number | null;
  waist: number | null;
  neck: number | null;
  hips: number | null;
  gender: string;
  units: Units;
  goalMode: string;
  goalType: string;
  bodyFat: number | null;
  experienceLevel?: 'beginner' | 'intermediate' | 'advanced';
  preferredPlanId?: string;
  logs: WorkoutLog[];
  measurementLogs: MeasurementLog[];
  schedules: ScheduleItem[];
  workoutTemplates: WorkoutTemplate[];
  workoutTemplateOrder?: string[];
  hiddenTemplateIds?: string[];
  customExercises?: CustomExercise[];
  favoriteExerciseIds?: ExerciseId[];
}

export interface AppData {
  version: AppVersion;
  users: Record<UserId, User>;
  currentUserId: UserId | null;
  settings: AppSettings;
}
