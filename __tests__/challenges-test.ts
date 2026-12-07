import { buildChallenges, daysLeft, myProgressKm, type ChallengeRow, type MemberRow } from '../src/features/challenges/api';
import type { Workout } from '../src/data/workouts';

// A fake for Supabase: tests do not talk to the internet (Lab 07: jest.mock)
jest.mock('../src/lib/supabase', () => ({ supabase: {} }));

// A small workout to build tests from
function workout(type: Workout['type'], distanceKm: number, startedAt: string): Workout {
  return { id: startedAt, type, startedAt, durationSec: 1800, distanceKm, steps: 0, calories: 0, route: [] };
}

const RUN_DECEMBER: ChallengeRow = {
  id: 'c1',
  title: 'December 50K',
  description: '',
  kind: 'team',
  workout_type: 'running',
  target_km: 50,
  starts_at: '2026-12-01T00:00:00Z',
  ends_at: '2026-12-31T23:59:59Z',
};

const SOLO_ANY: ChallengeRow = { ...RUN_DECEMBER, id: 'c2', title: 'Move 20 km', kind: 'solo', workout_type: 'any', target_km: 20 };

const WORKOUTS = [
  workout('running', 5, '2026-12-02T08:00:00Z'),
  workout('cycling', 12, '2026-12-03T08:00:00Z'),
  workout('running', 4, '2026-11-28T08:00:00Z'), // before the start
];

describe('myProgressKm', () => {
  test('counts only the right type inside the dates', () => {
    expect(myProgressKm(RUN_DECEMBER, WORKOUTS)).toBe(5);
  });

  test('"any" counts every type', () => {
    expect(myProgressKm(SOLO_ANY, WORKOUTS)).toBe(17);
  });
});

describe('daysLeft', () => {
  test('rounds up to whole days', () => {
    expect(daysLeft('2026-12-10T12:00:00Z', Date.parse('2026-12-08T00:00:00Z'))).toBe(3);
  });

  test('is 0 or less once it has ended', () => {
    expect(daysLeft('2026-12-01T00:00:00Z', Date.parse('2026-12-08T00:00:00Z'))).toBeLessThanOrEqual(0);
  });
});

describe('buildChallenges', () => {
  const now = Date.parse('2026-12-08T00:00:00Z');
  const members: MemberRow[] = [
    { challenge_id: 'c1', user_id: 'me', progress_km: 1 }, // out of date: my workouts say 5
    { challenge_id: 'c1', user_id: 'omar', progress_km: 10 },
    { challenge_id: 'c1', user_id: 'stranger', progress_km: 3 },
  ];
  const names = { omar: 'Omar' };

  test('team progress adds everyone, with my fresh km', () => {
    const [team] = buildChallenges([RUN_DECEMBER], members, 'me', names, WORKOUTS, now);
    expect(team.progressKm).toBe(18);
    expect(team.members).toBe(3);
    expect(team.joined).toBe(true);
  });

  test('shows only my friends by name', () => {
    const [team] = buildChallenges([RUN_DECEMBER], members, 'me', names, WORKOUTS, now);
    expect(team.friendsJoined).toEqual(['Omar']);
  });

  test('a solo challenge I have not joined still shows my progress', () => {
    const [solo] = buildChallenges([SOLO_ANY], [], 'me', names, WORKOUTS, now);
    expect(solo.joined).toBe(false);
    expect(solo.progressKm).toBe(17);
    expect(solo.members).toBe(0);
  });
});