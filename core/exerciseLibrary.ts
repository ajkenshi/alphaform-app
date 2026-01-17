import type { CustomExercise, ExerciseId } from './models';

export type ExerciseEntry = { id: ExerciseId; name: string };

export const EXERCISE_LIBRARY: Record<string, ExerciseEntry[]> = {
  chest: [
    { id: 'bench_flat_bb', name: 'Barbell Bench Press (Flat)' },
    { id: 'bench_incline_bb', name: 'Barbell Bench Press (Incline)' },
    { id: 'bench_decline_bb', name: 'Barbell Bench Press (Decline)' },
    { id: 'bench_flat_db', name: 'Dumbbell Bench Press (Flat)' },
    { id: 'bench_incline_db', name: 'Dumbbell Bench Press (Incline)' },
    { id: 'bench_decline_db', name: 'Dumbbell Bench Press (Decline)' },
    { id: 'machine_chest_press', name: 'Machine Chest Press' },
    { id: 'machine_chest_fly', name: 'Machine Chest Fly' },
    { id: 'bench_flat_db_fly', name: 'Dumbbell Fly' },
    { id: 'chest_dip', name: 'Chest Dips' },
    { id: 'cable_fly_high', name: 'Cable Fly (High)' },
    { id: 'cable_fly_mid', name: 'Cable Fly (Middle)' },
    { id: 'cable_fly_low', name: 'Cable Fly (Low)' },
    { id: 'push_up', name: 'Push Ups (Standard)' },
    { id: 'push_up_incline', name: 'Push Ups (Incline)' },
    { id: 'push_up_decline', name: 'Push Ups (Decline)' },
  ],
  back: [
    { id: 'lat_pulldown_std', name: 'Lat Pulldown (Standard)' },
    { id: 'lat_pulldown_wide', name: 'Lat Pulldown (Wide)' },
    { id: 'lat_pulldown_close', name: 'Lat Pulldown (Close)' },
    { id: 'pull_up', name: 'Pull Ups' },
    { id: 'chin_up', name: 'Chin Ups' },
    { id: 'seated_cable_row_std', name: 'Seated Cable Row (Standard)' },
    { id: 'seated_cable_row_wide', name: 'Seated Cable Row (Wide)' },
    { id: 'seated_cable_row_close', name: 'Seated Cable Row (Close)' },
    { id: 'bb_row', name: 'Barbell Row' },
    { id: 'db_row', name: 'Dumbbell Row (1 arm)' },
    { id: 'tbar_row', name: 'T-Bar Row' },
    { id: 'straight_arm_pd', name: 'Straight-Arm Pulldown' },
    { id: 'machine_row', name: 'Machine Row' },
    { id: 'rack_pull', name: 'Rack Pull' },
    { id: 'back_extension', name: 'Back Extensions' },
  ],
  shoulders: [
    { id: 'shoulder_press_db', name: 'Shoulder Press (Dumbbell)' },
    { id: 'shoulder_press_bb', name: 'Shoulder Press (Barbell)' },
    { id: 'shoulder_press_arnold', name: 'Shoulder Press (Arnold)' },
    { id: 'db_raise_lateral', name: 'Dumbbell Raises (Lateral)' },
    { id: 'db_raise_front', name: 'Dumbbell Raises (Front)' },
    { id: 'db_raise_front_neutral', name: 'Dumbbell Raises (Front Neutral Grip)' },
    { id: 'cable_raise_lateral', name: 'Cable Raises (Lateral)' },
    { id: 'cable_raise_front', name: 'Cable Raises (Front)' },
    { id: 'cable_raise_front_neutral', name: 'Cable Raises (Front Neutral Grip)' },
    { id: 'cable_raise_rope', name: 'Cable Raises (Rope)' },
    { id: 'upright_row_db', name: 'Upright Row (Dumbbell)' },
    { id: 'upright_row_bb', name: 'Upright Row (Barbell)' },
    { id: 'cable_upright_row_straight', name: 'Cable Upright Row (Straight Bar)' },
    { id: 'cable_upright_row_rope', name: 'Cable Upright Row (Rope)' },
    { id: 'face_pull', name: 'Face Pull' },
    { id: 'rear_delt_machine', name: 'Rear Delt Machine' },
    { id: 'db_rear_delt_fly_standard', name: 'Dumbbell Rear Delt Fly (Standard)' },
    { id: 'db_rear_delt_fly_chest_supported', name: 'Dumbbell Rear Delt Fly (Chest Supported)' },
  ],
  biceps: [
    { id: 'bb_curl_standing', name: 'Barbell Curl (Standing)' },
    { id: 'bb_curl_preacher', name: 'Barbell Curl (Preacher)' },
    { id: 'bb_curl_reverse', name: 'Barbell Curl (Reverse)' },
    { id: 'bb_curl_spider', name: 'Barbell Curl (Spider)' },
    { id: 'db_curl_standing', name: 'Dumbbell Curl (Standing)' },
    { id: 'db_curl_seated', name: 'Dumbbell Curl (Seated)' },
    { id: 'db_curl_alternating', name: 'Dumbbell Curl (Alternating)' },
    { id: 'db_curl_preacher', name: 'Dumbbell Curl (Preacher)' },
    { id: 'db_curl_preacher_one_arm', name: 'Dumbbell Curl (Preacher One Arm)' },
    { id: 'db_curl_reverse', name: 'Dumbbell Curl (Reverse)' },
    { id: 'db_curl_one_arm', name: 'Dumbbell Curl (One Arm)' },
    { id: 'db_hammer_standing', name: 'Dumbbell Hammer Curl (Standing)' },
    { id: 'db_hammer_seated', name: 'Dumbbell Hammer Curl (Seated)' },
    { id: 'db_hammer_alternating', name: 'Dumbbell Hammer Curl (Alternating)' },
    { id: 'db_hammer_preacher', name: 'Dumbbell Hammer Curl (Preacher)' },
    { id: 'db_hammer_preacher_one_arm', name: 'Dumbbell Hammer Curl (Preacher One Arm)' },
    { id: 'db_hammer_one_arm', name: 'Dumbbell Hammer Curl (One Arm)' },
    { id: 'ez_curl_standing', name: 'EZ-Bar Curl (Standing)' },
    { id: 'ez_curl_preacher', name: 'EZ-Bar Curl (Preacher)' },
    { id: 'ez_curl_reverse', name: 'EZ-Bar Curl (Reverse)' },
    { id: 'ez_curl_spider', name: 'EZ-Bar Curl (Spider)' },
    { id: 'cable_curl_straight', name: 'Cable Bicep Curl (Straight Bar)' },
    { id: 'cable_curl_one_arm', name: 'Cable Bicep Curl (One Arm)' },
    { id: 'cable_curl_rope', name: 'Cable Bicep Curl (Rope)' },
    { id: 'cable_curl_preacher_straight', name: 'Cable Bicep Curl (Preacher Straight Bar)' },
    { id: 'cable_curl_preacher_one_arm', name: 'Cable Bicep Curl (Preacher One Arm)' },
    { id: 'cable_curl_reverse', name: 'Cable Bicep Curl (Reverse)' },
  ],
  triceps: [
    { id: 'close_grip_bench', name: 'Close-Grip Bench Press' },
    { id: 'triceps_dip', name: 'Parallel Bar Dips' },
    { id: 'pushdown_bar', name: 'Cable Pushdown (Bar)' },
    { id: 'pushdown_rope', name: 'Cable Pushdown (Rope)' },
    { id: 'pushdown_vbar', name: 'Cable Pushdown (V-Bar)' },
    { id: 'oh_triceps_db', name: 'Overhead Tricep Extension (Dumbbell)' },
    { id: 'oh_triceps_cable', name: 'Overhead Tricep Extension (Rope)' },
    { id: 'oh_triceps_bb', name: 'Overhead Tricep Extension (Barbell)' },
    { id: 'triceps_kickback', name: 'Triceps Kickback' },
    { id: 'bench_dip', name: 'Bench Dips' },
  ],
  legs: [
    { id: 'back_squat_bb', name: 'Back Squat (Barbell)' },
    { id: 'back_squat_smith', name: 'Back Squat (Smith Machine)' },
    { id: 'squat_bw', name: 'Squat' },
    { id: 'front_squat_bb', name: 'Front Squat (Barbell)' },
    { id: 'front_squat_smith', name: 'Front Squat (Smith Machine)' },
    { id: 'front_squat_db', name: 'Front Squat (Dumbbell)' },
    { id: 'front_squat_kb', name: 'Front Squat (Kettlebell)' },
    { id: 'leg_press', name: 'Leg Press' },
    { id: 'hack_squat', name: 'Hack Squat' },
    { id: 'lunge_bw', name: 'Lunges (Bodyweight)' },
    { id: 'lunge_db', name: 'Lunges (Dumbbell)' },
    { id: 'lunge_bb', name: 'Lunges (Barbell)' },
    { id: 'lunge_kb', name: 'Lunges (Kettlebell)' },
    { id: 'bulgarian_split_bw', name: 'Bulgarian Split Squat (Bodyweight)' },
    { id: 'bulgarian_split_db', name: 'Bulgarian Split Squat (Dumbbell)' },
    { id: 'bulgarian_split_bb', name: 'Bulgarian Split Squat (Barbell)' },
    { id: 'bulgarian_split_smith', name: 'Bulgarian Split Squat (Smith Machine)' },
    { id: 'bulgarian_split_kb', name: 'Bulgarian Split Squat (Kettlebell)' },
    { id: 'leg_extension', name: 'Leg Extension' },
    { id: 'step_up_bw', name: 'Step-Up (Bodyweight)' },
    { id: 'step_up_db', name: 'Step-Up (Dumbbell)' },
    { id: 'step_up_bb', name: 'Step-Up (Barbell)' },
    { id: 'step_up_smith', name: 'Step-Up (Smith Machine)' },
    { id: 'step_up_kb', name: 'Step-Up (Kettlebell)' },
    { id: 'goblet_squat_bw', name: 'Goblet Squat (Bodyweight)' },
    { id: 'goblet_squat_db', name: 'Goblet Squat (Dumbbell)' },
    { id: 'goblet_squat_kb', name: 'Goblet Squat (Kettlebell)' },
    { id: 'sissy_squat', name: 'Sissy Squat' },
    { id: 'rdl_bb', name: 'Romanian Deadlift (Barbell)' },
    { id: 'rdl_smith', name: 'Romanian Deadlift (Smith Machine)' },
    { id: 'rdl_db', name: 'Romanian Deadlift (Dumbbell)' },
    { id: 'single_leg_rdl_bw', name: 'Single-Leg RDL (Bodyweight)' },
    { id: 'single_leg_rdl_db', name: 'Single-Leg RDL (Dumbbell)' },
    { id: 'single_leg_rdl_kb', name: 'Single-Leg RDL (Kettlebell)' },
    { id: 'leg_curl_seated', name: 'Leg Curl (Seated)' },
    { id: 'leg_curl_lying', name: 'Leg Curl (Lying)' },
    { id: 'good_morning_bw', name: 'Good Morning (Bodyweight)' },
    { id: 'good_morning_db', name: 'Good Morning (Dumbbell)' },
    { id: 'good_morning_bb', name: 'Good Morning (Barbell)' },
    { id: 'good_morning_kb', name: 'Good Morning (Kettlebell)' },
    { id: 'hip_thrust_bw', name: 'Hip Thrust (Bodyweight)' },
    { id: 'hip_thrust_bb', name: 'Hip Thrust (Barbell)' },
    { id: 'hip_thrust_smith', name: 'Hip Thrust (Smith Machine)' },
    { id: 'glute_bridge_bw', name: 'Glute Bridge (Bodyweight)' },
    { id: 'glute_bridge_db', name: 'Glute Bridge (Dumbbell)' },
    { id: 'glute_bridge_bb', name: 'Glute Bridge (Barbell)' },
    { id: 'glute_bridge_kb', name: 'Glute Bridge (Kettlebell)' },
    { id: 'cable_pull_through', name: 'Cable Pull-Through' },
    { id: 'nordic_curl', name: 'Nordic Curl' },
  ],
  cardio: [
    { id: 'treadmill_run', name: 'Treadmill (Run)' },
    { id: 'treadmill_walk', name: 'Treadmill (Walk)' },
    { id: 'stair_climber', name: 'Stair Climber' },
    { id: 'elliptical', name: 'Elliptical' },
    { id: 'rowing_machine', name: 'Rowing Machine' },
    { id: 'stationary_bike', name: 'Stationary Bike' },
    { id: 'outdoor_run', name: 'Outdoor Run' },
    { id: 'outdoor_walk', name: 'Outdoor Walk' },
  ],
};

export function getExerciseName(exerciseId: ExerciseId): string | null {
  for (const group of Object.values(EXERCISE_LIBRARY)) {
    const match = group.find((exercise) => exercise.id === exerciseId);
    if (match) return match.name;
  }
  return null;
}

export function getAllExercises(): { id: ExerciseId; name: string; group: string }[] {
  const results: { id: ExerciseId; name: string; group: string }[] = [];
  Object.entries(EXERCISE_LIBRARY).forEach(([group, exercises]) => {
    exercises.forEach((exercise) => {
      results.push({ id: exercise.id, name: exercise.name, group });
    });
  });
  return results;
}

const BODYWEIGHT_LOAD_FACTORS: Partial<Record<ExerciseId, number>> = {
  push_up: 0.64,
  push_up_incline: 0.55,
  push_up_decline: 0.72,
  pull_up: 0.95,
  chin_up: 0.95,
  chest_dip: 0.9,
  triceps_dip: 0.9,
  bench_dip: 0.7,
  squat_bw: 0.7,
  lunge_bw: 0.7,
  bulgarian_split_bw: 0.7,
  step_up_bw: 0.7,
  goblet_squat_bw: 0.7,
  single_leg_rdl_bw: 0.7,
  good_morning_bw: 0.7,
  hip_thrust_bw: 0.75,
  glute_bridge_bw: 0.75,
  nordic_curl: 0.8,
};

export function getBodyweightLoadFactor(exerciseId: ExerciseId): number {
  return BODYWEIGHT_LOAD_FACTORS[exerciseId] ?? 0.7;
}

export function getCustomExerciseName(
  exerciseId: ExerciseId,
  customExercises?: CustomExercise[],
): string | null {
  if (!customExercises?.length) return null;
  const match = customExercises.find((exercise) => exercise.id === exerciseId);
  return match ? match.name : null;
}

export function getExerciseNameForUser(
  exerciseId: ExerciseId,
  customExercises?: CustomExercise[],
): string | null {
  return getCustomExerciseName(exerciseId, customExercises) ?? getExerciseName(exerciseId);
}

export function getAllExercisesForUser(
  customExercises?: CustomExercise[],
): { id: ExerciseId; name: string; group: string }[] {
  const results = [...getAllExercises()];
  if (!customExercises?.length) return results;
  customExercises.forEach((exercise) => {
    if (!exercise?.id || !exercise?.name) return;
    results.push({ id: exercise.id, name: exercise.name, group: exercise.groupKey });
  });
  return results;
}
