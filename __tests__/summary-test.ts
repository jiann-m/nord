import { buildShareText, isLongestOfType } from '../src/features/summary/api';
import type { Workout } from '../src/data/workouts';

// A small workout to build tests from
function workout(type: Workout['type'], distanceKm: number): Workout {
  return { id: `${type}-${distanceKm}`, type, startedAt: '2026-12-08T08:00:00Z', durationSec: 1500, distanceKm, steps: 0, calories: 0, route: [] };
}

describe('buildShareText', () => {
  test('has the title and the numbers', () => {
    expect(buildShareText('Run', '5.00 km · 25:00 · 5:00 /km', false, null, '')).toBe(
      'I just finished a run on Nord\n5.00 km · 25:00 · 5:00 /km',
    );
  });

  test('adds the record, the weather and the note when there are some', () => {
    const text = buildShareText('Walk', '3.00 km', true, '18°C · sunny', '  Felt strong  ');
    expect(text).toBe('I just finished a walk on Nord\n3.00 km\nNew personal record!\n18°C · sunny\n"Felt strong"');
  });
});

describe('isLongestOfType', () => {
  const saved = [workout('running', 5), workout('cycling', 20)];

  test('longer than every saved run is a record', () => {
    expect(isLongestOfType(workout('running', 6), saved)).toBe(true);
  });

  test('a longer ride does not count against a run', () => {
    expect(isLongestOfType(workout('running', 5.5), saved)).toBe(true);
    expect(isLongestOfType(workout('cycling', 10), saved)).toBe(false);
  });
});