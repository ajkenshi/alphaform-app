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
      { group: 'shoulders', exerciseId: 'shoulder_press_bb' },
      { group: 'shoulders', exerciseId: 'db_raise_lateral' },
      { group: 'triceps', exerciseId: 'pushdown_rope' },
    ],
  },
  {
    id: 'pull',
    name: 'Pull (Back / Biceps)',
    items: [
      { group: 'back', exerciseId: 'lat_pulldown_std' },
      { group: 'back', exerciseId: 'bb_row' },
      { group: 'back', exerciseId: 'machine_row' },
      { group: 'biceps', exerciseId: 'bb_curl_standing' },
      { group: 'biceps', exerciseId: 'db_hammer_standing' },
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
      { group: 'back', exerciseId: 'lat_pulldown_std' },
      { group: 'shoulders', exerciseId: 'shoulder_press_db' },
      { group: 'biceps', exerciseId: 'ez_curl_standing' },
      { group: 'triceps', exerciseId: 'pushdown_bar' },
    ],
  },
  {
    id: 'full',
    name: 'Full Body',
    items: [
      { group: 'chest', exerciseId: 'push_up' },
      { group: 'back', exerciseId: 'seated_cable_row_std' },
      { group: 'legs', exerciseId: 'goblet_squat' },
      { group: 'shoulders', exerciseId: 'db_raise_lateral' },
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
  const merged = new Map<string, WorkoutTemplate>();
  DEFAULT_WORKOUT_TEMPLATES.forEach((template) => merged.set(template.id, template));
  custom.forEach((template) => merged.set(template.id, template));
  const hidden = new Set(user?.hiddenTemplateIds ?? []);
  const list = Array.from(merged.values()).filter((template) => !hidden.has(template.id));
  const order = user?.workoutTemplateOrder ?? [];
  if (!order.length) return list;
  const orderIndex = new Map(order.map((id, index) => [id, index]));
  return [...list].sort((a, b) => {
    const aIndex = orderIndex.get(a.id);
    const bIndex = orderIndex.get(b.id);
    if (aIndex === undefined && bIndex === undefined) return 0;
    if (aIndex === undefined) return 1;
    if (bIndex === undefined) return -1;
    return aIndex - bIndex;
  });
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
