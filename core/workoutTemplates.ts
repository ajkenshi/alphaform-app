import type { User, WorkoutTemplate, WorksetStrength } from './models';
import { getExerciseName } from './exerciseLibrary';

type TemplateItem = {
  group: string;
  exerciseId: string;
};

type TemplateSeed = {
  id: string;
  name: string;
  items: TemplateItem[];
};

const TEMPLATE_SEEDS: TemplateSeed[] = [
  {
    id: 'push',
    name: 'Push (Chest / Shoulders / Triceps)',
    items: [
      { group: 'chest', exerciseId: 'bench_flat_bb' },
      { group: 'chest', exerciseId: 'bench_incline_db' },
      { group: 'shoulders', exerciseId: 'ohp_bb' },
      { group: 'shoulders', exerciseId: 'lat_raise_db' },
      { group: 'triceps', exerciseId: 'pushdown_rope' },
    ],
  },
  {
    id: 'pull',
    name: 'Pull (Back / Biceps)',
    items: [
      { group: 'back', exerciseId: 'lat_pulldown' },
      { group: 'back', exerciseId: 'bb_row' },
      { group: 'back', exerciseId: 'machine_row' },
      { group: 'biceps', exerciseId: 'bb_curl' },
      { group: 'biceps', exerciseId: 'hammer_curl' },
    ],
  },
  {
    id: 'legs',
    name: 'Legs (Quad / Hamstring / Glutes)',
    items: [
      { group: 'legs', exerciseId: 'back_squat_bb' },
      { group: 'legs', exerciseId: 'leg_press' },
      { group: 'legs', exerciseId: 'rdl_bb' },
      { group: 'legs', exerciseId: 'leg_curl_seated' },
    ],
  },
  {
    id: 'upper',
    name: 'Upper Body',
    items: [
      { group: 'chest', exerciseId: 'bench_flat_db' },
      { group: 'back', exerciseId: 'lat_pulldown' },
      { group: 'shoulders', exerciseId: 'ohp_db' },
      { group: 'biceps', exerciseId: 'ezbar_curl' },
      { group: 'triceps', exerciseId: 'pushdown_bar' },
    ],
  },
  {
    id: 'full',
    name: 'Full Body',
    items: [
      { group: 'chest', exerciseId: 'push_up' },
      { group: 'back', exerciseId: 'seated_cable_row' },
      { group: 'legs', exerciseId: 'goblet_squat' },
      { group: 'shoulders', exerciseId: 'lat_raise_db' },
    ],
  },
];

export const DEFAULT_WORKOUT_TEMPLATES: WorkoutTemplate[] = TEMPLATE_SEEDS.map((seed) => ({
  id: seed.id,
  name: seed.name,
  worksets: seed.items.map((item) => buildTemplateWorkset(item.group, item.exerciseId)),
}));

export function getAllWorkoutTemplates(user: User | null): WorkoutTemplate[] {
  const custom = user?.workoutTemplates ?? [];
  return [...DEFAULT_WORKOUT_TEMPLATES, ...custom];
}

function buildTemplateWorkset(group: string, exerciseId: string): WorksetStrength {
  const exercise = getExerciseName(exerciseId) ?? exerciseId;
  return {
    type: 'strength',
    group,
    exerciseId,
    exercise,
    sets: 1,
    reps: 0,
    repsPerSet: 0,
    weight: 0,
  };
}
