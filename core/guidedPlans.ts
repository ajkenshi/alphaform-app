import { generateId } from './ids';
import { DEFAULT_WORKOUT_TEMPLATES } from './workoutTemplates';
import type { ScheduleItem, WorkoutTemplate } from './models';

export type PlanOption = {
  id: string;
  title: string;
  description: string;
  days: number[];
  dayTemplates: string[];
  experience: 'beginner' | 'intermediate' | 'advanced';
  focus: 'fat_loss' | 'muscle_gain' | 'recomp';
};

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const PLAN_OPTIONS: PlanOption[] = [
  {
    id: 'full-3',
    title: '3-day Full Body',
    description: 'Balanced full-body sessions for consistency and recovery.',
    days: [1, 3, 5],
    dayTemplates: ['full', 'full', 'full'],
    experience: 'beginner',
    focus: 'fat_loss',
  },
  {
    id: 'upper-lower-4',
    title: '4-day Upper / Lower',
    description: 'Strength and physique focus with shared volume across the week.',
    days: [1, 3, 5, 6],
    dayTemplates: ['upper', 'legs', 'upper', 'legs'],
    experience: 'intermediate',
    focus: 'recomp',
  },
  {
    id: 'ppl-5',
    title: '5-day Push / Pull / Legs',
    description: 'Higher frequency split for faster progression and skill practice.',
    days: [1, 2, 4, 5, 6],
    dayTemplates: ['push', 'pull', 'legs', 'push', 'pull'],
    experience: 'advanced',
    focus: 'muscle_gain',
  },
];

type ApplyPlanParams = {
  planId: string;
  existingTemplates?: WorkoutTemplate[];
};

export function buildPlanApplication({ planId, existingTemplates = [] }: ApplyPlanParams): {
  schedules: ScheduleItem[];
  workoutTemplateOrder: string[];
  preferredPlanId: string;
} {
  const plan = PLAN_OPTIONS.find((item) => item.id === planId) ?? PLAN_OPTIONS[0];
  const planTemplateIds = new Set([
    ...plan.dayTemplates,
    ...DEFAULT_WORKOUT_TEMPLATES.map((template) => template.id),
    ...existingTemplates.map((template) => template.id),
  ]);
  const workoutTemplateOrder = Array.from(planTemplateIds);

  const schedules: ScheduleItem[] = plan.days.map((weekday, index) => ({
    id: generateId('schedule'),
    days: [weekday],
    weekday,
    templateId: plan.dayTemplates[index] ?? plan.dayTemplates[0],
    name: `${plan.title} - ${WEEKDAY_LABELS[weekday]}`,
    createdAt: new Date().toISOString(),
    repeat: 'weekly',
  }));

  return {
    schedules,
    workoutTemplateOrder,
    preferredPlanId: plan.id,
  };
}
