import { filterWorkouts, totalDistanceKm } from '../src/features/history/api';
import type { Workout } from '../src/data/workouts';

// A small workout to build tests from
function workout(type: Workout['type'], distanceKm: number, startedAt: string): Workout {
  return { id: `${type}-${startedAt}`, type, startedAt, durationSec: 1500, distanceKm, steps: 0, calories: 0, route: [] };
}

const list = [
  workout('running', 5, '2026-12-01T08:00:00Z'),
  workout('cycling', 20, '2026-12-03T08:00:00Z'),
  workout('running', 3, '2026-12-05T08:00:00Z'),
];

describe('filterWorkouts', () => {
  test('"all" keeps every workout, newest first', () => {
    expect(filterWorkouts(list, 'all').map((w) => w.startedAt)).toEqual([
      '2026-12-05T08:00:00Z',
      '2026-12-03T08:00:00Z',
      '2026-12-01T08:00:00Z',
    ]);
  });

  test('a type keeps only that type', () => {
    expect(filterWorkouts(list, 'running').map((w) => w.distanceKm)).toEqual([3, 5]);
    expect(filterWorkouts(list, 'walking')).toEqual([]);
  });

  test('does not change the list it was given', () => {
    filterWorkouts(list, 'all');
    expect(list[0].startedAt).toBe('2026-12-01T08:00:00Z');
  });
});

describe('totalDistanceKm', () => {
  test('adds up the distances', () => {
    expect(totalDistanceKm(list)).toBe(28);
  });

  test('no workouts is 0 km', () => {
    expect(totalDistanceKm([])).toBe(0);
  });
});