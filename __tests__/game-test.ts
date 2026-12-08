import {
  bearingBetween, coinsAhead, coinsAlong, collectCoins, levelFor, milestonesPassed, pointAhead,
} from '../src/features/tracking/game';
import { kmBetween } from '../src/services/distance';

const start = { latitude: 30.1185, longitude: 31.605 };

describe('bearingBetween', () => {
  test('due north is 0 and due east is 90', () => {
    expect(bearingBetween(start, { latitude: 30.2, longitude: 31.605 })).toBeCloseTo(0, 0);
    expect(bearingBetween(start, { latitude: 30.1185, longitude: 31.7 })).toBeCloseTo(90, 0);
  });
});

describe('pointAhead', () => {
  test('100 m to the east is 100 m away', () => {
    const ahead = pointAhead(start, 90, 100);
    expect(kmBetween(start, ahead) * 1000).toBeCloseTo(100, 0);
  });
});

describe('coinsAlong', () => {
  test('a 330 m straight line gets a coin every 60 m (5 coins)', () => {
    const end = pointAhead(start, 0, 330);
    expect(coinsAlong([start, end])).toHaveLength(5);
  });

  test('a route with one point has no coins', () => {
    expect(coinsAlong([start])).toEqual([]);
  });
});

describe('collectCoins', () => {
  test('picks up the coin you stand on and keeps the far one', () => {
    const near = { id: 'a', ...pointAhead(start, 0, 5) };
    const far = { id: 'b', ...pointAhead(start, 0, 200) };
    const result = collectCoins([near, far], start);
    expect(result.collected).toBe(1);
    expect(result.left).toEqual([far]);
  });

  test('coinsAhead puts three coins in front of you', () => {
    const coins = coinsAhead(start, 90, 1);
    expect(coins).toHaveLength(3);
    expect(coins[0].longitude).toBeGreaterThan(start.longitude);
  });
});

describe('levels and milestones', () => {
  test('0 XP is level 1, 450 XP is level 3', () => {
    expect(levelFor(0).level).toBe(1);
    expect(levelFor(450).level).toBe(3);
    expect(levelFor(450).toNext).toBe(150);
  });

  test('going from 0.4 km to 1.1 km passes two 0.5 km marks', () => {
    expect(milestonesPassed(0.4, 1.1)).toBe(2);
    expect(milestonesPassed(0.1, 0.3)).toBe(0);
  });
});