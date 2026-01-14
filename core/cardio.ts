import type { Units } from './models';

export function isStairClimber(exerciseId?: string): boolean {
  return (exerciseId || '').toLowerCase() === 'stair_climber';
}

export function parseDurationInput(value: string): number | null {
  const text = value.trim();
  if (!text) return null;
  if (text.includes(':')) {
    const [minStr, secStr] = text.split(':');
    if (!secStr) return null;
    const minutes = Number(minStr);
    const seconds = Number(secStr);
    if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) return null;
    if (minutes < 0 || seconds < 0 || seconds >= 60) return null;
    return minutes + seconds / 60;
  }
  const num = Number(text);
  if (!Number.isFinite(num)) return null;
  return num;
}

export function formatDurationMinutes(value?: number): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '';
  const totalSeconds = Math.round(value * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.abs(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function getCardioDistanceLabel(exerciseId: string | undefined, units: Units): string {
  if (isStairClimber(exerciseId)) return 'Steps';
  const unit = units === 'metric' ? 'km' : 'mi';
  return `Distance (${unit})`;
}

export function formatCardioDistance(
  value: number,
  exerciseId: string | undefined,
  units: Units,
): string {
  if (isStairClimber(exerciseId)) {
    return `${Math.round(value)} steps`;
  }
  const unit = units === 'metric' ? 'km' : 'mi';
  return `${value.toFixed(1)} ${unit}`;
}

export function shouldCountDistance(exerciseId: string | undefined): boolean {
  return !isStairClimber(exerciseId);
}
