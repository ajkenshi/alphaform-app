import type { ExerciseId } from './models';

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
    { id: 'lat_pulldown', name: 'Lat Pulldown' },
    { id: 'pull_up', name: 'Pull Ups / Chin Ups' },
    { id: 'seated_cable_row', name: 'Seated Cable Row' },
    { id: 'bb_row', name: 'Barbell Row' },
    { id: 'db_row', name: 'Dumbbell Row (1 arm)' },
    { id: 'tbar_row', name: 'T-Bar Row' },
    { id: 'straight_arm_pd', name: 'Straight-Arm Pulldown' },
    { id: 'machine_row', name: 'Machine Row' },
    { id: 'rack_pull', name: 'Rack Pull' },
    { id: 'back_extension', name: 'Back Extensions' },
  ],
  shoulders: [
    { id: 'ohp_bb', name: 'Overhead Press (Barbell)' },
    { id: 'ohp_db', name: 'Overhead Press (Dumbbell)' },
    { id: 'arnold_press', name: 'Arnold Press' },
    { id: 'lat_raise_db', name: 'Lateral Raise (Dumbbell)' },
    { id: 'lat_raise_cable', name: 'Cable Lateral Raise' },
    { id: 'front_raise_db', name: 'Front Raise (Dumbbell)' },
    { id: 'reverse_fly_db', name: 'Reverse Fly (Dumbbell)' },
    { id: 'face_pull', name: 'Face Pull' },
    { id: 'upright_row', name: 'Upright Row' },
    { id: 'rear_delt_machine', name: 'Rear Delt Machine' },
  ],
  biceps: [
    { id: 'bb_curl', name: 'Barbell Curl' },
    { id: 'ezbar_curl', name: 'EZ-Bar Curl' },
    { id: 'db_curl_alt', name: 'Alternating Dumbbell Curl' },
    { id: 'incline_db_curl', name: 'Incline Dumbbell Curl' },
    { id: 'preacher_curl', name: 'Preacher Curl' },
    { id: 'hammer_curl', name: 'Hammer Curl' },
    { id: 'cable_curl', name: 'Cable Curl' },
    { id: 'concentration_curl', name: 'Concentration Curl' },
    { id: 'spider_curl', name: 'Spider Curl' },
    { id: 'rope_hammer_curl', name: 'Cable Hammer Curl (Rope)' },
  ],
  triceps: [
    { id: 'close_grip_bench', name: 'Close-Grip Bench Press' },
    { id: 'triceps_dip', name: 'Triceps Dips' },
    { id: 'skullcrusher_bb', name: 'Skullcrusher (Barbell)' },
    { id: 'skullcrusher_db', name: 'Skullcrusher (Dumbbell)' },
    { id: 'pushdown_bar', name: 'Cable Pushdown (Bar)' },
    { id: 'pushdown_rope', name: 'Cable Pushdown (Rope)' },
    { id: 'oh_triceps_db', name: 'Overhead Triceps Extension (DB)' },
    { id: 'oh_triceps_cable', name: 'Overhead Triceps Extension (Cable)' },
    { id: 'triceps_kickback', name: 'Triceps Kickback' },
    { id: 'bench_dip', name: 'Bench Dips' },
  ],
  legs: [
    { id: 'back_squat_bb', name: 'Back Squat (Barbell)' },
    { id: 'front_squat_bb', name: 'Front Squat (Barbell)' },
    { id: 'leg_press', name: 'Leg Press' },
    { id: 'hack_squat', name: 'Hack Squat' },
    { id: 'db_lunge', name: 'Dumbbell Lunge' },
    { id: 'bulgarian_split', name: 'Bulgarian Split Squat' },
    { id: 'leg_extension', name: 'Leg Extension' },
    { id: 'step_up_db', name: 'Step-Up (Dumbbells)' },
    { id: 'goblet_squat', name: 'Goblet Squat' },
    { id: 'sissy_squat', name: 'Sissy Squat' },
    { id: 'rdl_bb', name: 'Romanian Deadlift (Barbell)' },
    { id: 'leg_curl_seated', name: 'Seated Leg Curl' },
    { id: 'leg_curl_lying', name: 'Lying Leg Curl' },
    { id: 'good_morning_bb', name: 'Good Morning (Barbell)' },
    { id: 'hip_thrust_bb', name: 'Hip Thrust (Barbell)' },
    { id: 'glute_bridge_bb', name: 'Glute Bridge (Barbell)' },
    { id: 'cable_pull_through', name: 'Cable Pull-Through' },
    { id: 'single_leg_rdl_db', name: 'Single-Leg RDL (Dumbbell)' },
    { id: 'nordic_curl', name: 'Nordic Curl' },
    { id: 'glute_ham_raise', name: 'Glute-Ham Raise' },
  ],
  cardio: [
    { id: 'treadmill_run', name: 'Treadmill (Run)' },
    { id: 'treadmill_walk', name: 'Treadmill (Walk)' },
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
