export type Units = 'imperial' | 'metric';
export type DateFormat = 'pretty' | 'us' | 'eu';
export type MeasurementUnit = 'in' | 'cm';

export interface ExerciseDefinition {
  id: string;
  name: string;
  subGroup?: string;
}

export interface ExerciseGroup {
  label: string;
  exercises: ExerciseDefinition[];
}

export type ExerciseLibrary = Record<string, ExerciseGroup>;

export interface StrengthWorkset {
  group: string;
  exerciseId: string;
  exercise: string;
  sets: number;
  reps: number;
  repsPerSet: number;
  weight: number;
}

export interface CardioWorkset {
  group: 'cardio';
  exerciseId: string;
  exercise: string;
  sets: number;
  durationMinutes: number;
  distance: number | null;
}

export type Workset = StrengthWorkset | CardioWorkset;

export interface WorkoutLog {
  date: string;
  name: string;
  weight: number | null;
  worksets: Workset[];
}

export interface MeasurementEntry {
  date: string;
  chest?: number;
  arms?: number;
  waist?: number;
  hips?: number;
  thighs?: number;
  calves?: number;
  neck?: number;
  weight?: number;
}

export interface AppSettings {
  units: Units;
  dateFormat: DateFormat;
  weightPrecision: number;
  measurementUnit: MeasurementUnit;
}

export interface WorkoutTemplateItem {
  group: string;
  exerciseId: string;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  items: WorkoutTemplateItem[];
  createdAt?: string;
}

export interface WorkoutSchedule {
  id: string;
  days?: number[];
  weekday: number;
  templateId: string;
  name: string;
  createdAt?: string;
  repeat?: 'multi' | 'weekly';
}

export interface UserProfile {
  id: string;
  name: string;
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
  logs: WorkoutLog[];
  measurementLogs: MeasurementEntry[];
  schedules: WorkoutSchedule[];
  workoutTemplates: WorkoutTemplate[];
}

export interface AppData {
  version: number;
  users: Record<string, UserProfile>;
  currentUserId: string | null;
  settings: AppSettings;
}
