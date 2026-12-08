import { dailyAverage, getStats, inPeriod, routesFor, stepRanges } from '../src/features/stats/api';
import type { RoutePoint, Workout } from '../src/data/workouts';

const DAY_MS = 24 * 60 * 60 * 1000;

// A workout that started a number of days ago, with a route of a few points
function workout(daysAgo: number, distanceKm: number, points: number): Workout {
  const route: RoutePoint[] = [];
  for (let i = 0; i < points; i++) {
    route.push({ latitude: 30.11 + i * 0.001, longitude: 31.6 });
  }
  const startedAt = new Date(Date.now() - daysAgo * DAY_MS).toISOString();
  return { id: `w${daysAgo}`, type: 'running', startedAt, durationSec: 1800, distanceKm, steps: 0, calories: 300, route };
}

const WORKOUTS = [
  workout(0, 5, 3), // today, with a route
  workout(3, 4, 1), // this week, but only one GPS point
  workout(10, 6, 4), // last week
  workout(40, 8, 4), // too old for both periods
];

describe('inPeriod', () => {
  test('a week is the last 7 days', () => {
    expect(inPeriod(WORKOUTS, 'week').length).toBe(2);
  });

  test('a month is the last 28 days', () => {
    expect(inPeriod(WORKOUTS, 'month').length).toBe(3);
  });
});

describe('routesFor', () => {
  test('keeps only routes that can be drawn (2 points or more)', () => {
    const routes = routesFor(WORKOUTS, 'week');
    expect(routes.length).toBe(1);
    expect(routes[0].length).toBe(3);
  });

  test('the month has the routes of both weeks', () => {
    expect(routesFor(WORKOUTS, 'month').length).toBe(2);
  });
});

describe('getStats', () => {
  test('this week adds up only this week', () => {
    const stats = getStats(WORKOUTS, 'week');
    expect(stats.now.count).toBe(2);
    expect(stats.now.distanceKm).toBe(9);
  });
});

describe('stepRanges', () => {
  const now = new Date(2026, 11, 8, 15, 30); // 8 Dec 2026, 3:30 pm

  test('today starts at midnight', () => {
    const { todayStart } = stepRanges(now);
    expect(todayStart).toEqual(new Date(2026, 11, 8, 0, 0));
  });

  test('the 7 days start at midnight 6 days ago', () => {
    const { weekStart } = stepRanges(now);
    expect(weekStart).toEqual(new Date(2026, 11, 2, 0, 0));
  });
});

describe('dailyAverage', () => {
  test('divides the week by 7 and rounds', () => {
    expect(dailyAverage(50000)).toBe(7143);
  });
});