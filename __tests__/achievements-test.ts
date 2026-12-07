import { currentFor, getBadges, newlyEarned, type BadgeRule } from '../src/features/achievements/api';
import { getSplits } from '../src/features/details/api';
import type { Workout } from '../src/data/workouts';

// A fake for Supabase: tests do not talk to the internet (Lab 07: jest.mock)
jest.mock('../src/lib/supabase', () => ({ supabase: {} }));

// A small workout to build tests from
function workout(type: Workout['type'], distanceKm: number, startedAt: string): Workout {
  return { id: startedAt, type, startedAt, durationSec: 1800, distanceKm, steps: 0, calories: 0, route: [] };
}

const RULES: BadgeRule[] = [
  { id: 'first', title: 'First steps', description: '', icon: 'footsteps', ruleType: 'workout_count', target: 1 },
  { id: '5k', title: '5K runner', description: '', icon: 'ribbon', ruleType: 'longest_run_km', target: 5 },
];

describe('currentFor', () => {
  const workouts = [workout('running', 6, '2026-12-01T09:00:00'), workout('cycling', 20, '2026-12-02T07:00:00')];

  test('counts the workouts', () => {
    expect(currentFor('workout_count', workouts)).toBe(2);
  });

  test('the longest run ignores rides', () => {
    expect(currentFor('longest_run_km', workouts)).toBe(6);
  });

  test('adds up every km', () => {
    expect(currentFor('total_km', workouts)).toBe(26);
  });
});

describe('newlyEarned', () => {
  test('a badge reached and not saved yet is new', () => {
    const badges = getBadges(RULES, [workout('running', 5.2, '2026-12-01T09:00:00')]);
    expect(newlyEarned(badges, {})).toEqual(['first', '5k']);
  });

  test('a badge already saved is not new again', () => {
    const badges = getBadges(RULES, [workout('running', 5.2, '2026-12-01T09:00:00')]);
    expect(newlyEarned(badges, { first: '2026-11-01T00:00:00Z' })).toEqual(['5k']);
  });
});

describe('getSplits', () => {
  test('no GPS times: 2.5 km in 25 min gives 10 min per km', () => {
    const w = { ...workout('running', 2.5, '2026-12-01T09:00:00'), durationSec: 1500 };
    const splits = getSplits(w);
    expect(splits.length).toBe(3);
    expect(splits[0].seconds).toBeCloseTo(600);
    expect(splits[2].km).toBeCloseTo(0.5);
  });

  test('with GPS times: the time comes from the points', () => {
    // Two points about 1.11 km apart (0.01 degree of latitude), 300 seconds apart
    const route = [
      { latitude: 30.0, longitude: 31.0, timestamp: 0 },
      { latitude: 30.01, longitude: 31.0, timestamp: 300000 },
    ];
    const w = { ...workout('running', 1.11, '2026-12-01T09:00:00'), route };
    const splits = getSplits(w);
    expect(splits.length).toBe(2);
    expect(splits[0].km).toBe(1);
    expect(splits[0].seconds).toBeCloseTo(270, 0); // 1 km of 1.11 km = 90% of 300 s
  });
});