import type { ExerciseId } from './models';

export type ExerciseMedia = {
  id: ExerciseId;
  title: string;
  gif?: string | number;
  tips: string[];
  focus?: string;
};

// Temporary toggle to hide media UI while finishing core features.
export const MEDIA_ENABLED = false;

const CDN = 'https://raw.githubusercontent.com/andrewmichaelsmith/fit-media/main/gifs';

export const EXERCISE_MEDIA: Record<ExerciseId, ExerciseMedia> = {
  bench_flat_bb: {
    id: 'bench_flat_bb',
    title: 'Barbell Bench Press',
    // Local gif for testing; replace or expand as more assets are added.
    gif: require('@/assets/media/exercises/bench_press_flat.gif'),
    tips: [
      'Set feet and glutes before unracking.',
      'Lower to mid-chest with elbows 45°.',
      'Press up while keeping shoulder blades pinned.',
    ],
    focus: 'Chest · Triceps · Front delts',
  },
  bench_incline_db: {
    id: 'bench_incline_db',
    title: 'Incline Dumbbell Press',
    gif: `${CDN}/incline-dumbbell-press.gif`,
    tips: [
      'Slight tuck of elbows to protect shoulders.',
      'Pause briefly at the bottom for control.',
      'Drive up and together without clanking bells.',
    ],
    focus: 'Upper chest · Triceps',
  },
  db_row: {
    id: 'db_row',
    title: 'One-Arm Dumbbell Row',
    gif: `${CDN}/single-arm-row.gif`,
    tips: [
      'Brace the core; keep spine neutral.',
      'Row toward hip, not chest, to hit lats.',
      'Control the lower—no torso twisting.',
    ],
    focus: 'Lats · Upper back',
  },
  squat_bw: {
    id: 'squat_bw',
    title: 'Bodyweight Squat',
    gif: `${CDN}/bodyweight-squat.gif`,
    tips: [
      'Tripod the feet; let the knees track over toes.',
      'Sit between the hips, chest tall.',
      'Stand and finish with glutes, not lower back.',
    ],
    focus: 'Quads · Glutes · Core',
  },
  rdl_bb: {
    id: 'rdl_bb',
    title: 'Romanian Deadlift',
    gif: `${CDN}/romanian-deadlift.gif`,
    tips: [
      'Soft knees, hinge from the hips.',
      'Keep bar close to legs; lats engaged.',
      'Stop when hamstrings load—don’t lose the back.',
    ],
    focus: 'Hamstrings · Glutes',
  },
  pull_up: {
    id: 'pull_up',
    title: 'Pull-Up',
    gif: `${CDN}/pull-up.gif`,
    tips: [
      'Grip just outside shoulder width.',
      'Lead with the chest; avoid swinging.',
      'Full hang to chin over bar for each rep.',
    ],
    focus: 'Lats · Upper back',
  },
  push_up: {
    id: 'push_up',
    title: 'Push-Up',
    gif: `${CDN}/push-up.gif`,
    tips: [
      'Wrists under shoulders; ribs down.',
      'Elbows ~45°; keep a straight line head to heel.',
      'Pause briefly near floor for control.',
    ],
    focus: 'Chest · Triceps · Core',
  },
};

export function getExerciseMedia(exerciseId: ExerciseId): ExerciseMedia | null {
  return EXERCISE_MEDIA[exerciseId] ?? null;
}
