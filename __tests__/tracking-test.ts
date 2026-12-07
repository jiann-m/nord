import { caloriesFor, estimateSteps, kmBetween, speedKmh } from '../src/features/tracking/api';

// Fakes for the phone's GPS and step sensor: a computer has neither (Lab 07: jest.mock)
jest.mock('expo-location');
jest.mock('expo-sensors');
// A fake for the routes in Supabase: tests do not talk to the internet
jest.mock('../src/services/routes', () => ({ fetchRoutePoints: jest.fn() }));

describe('kmBetween', () => {
  test('is 0 for the same point', () => {
    const point = { latitude: 30.1185, longitude: 31.605 };
    expect(kmBetween(point, point)).toBe(0);
  });

  test('one degree of latitude is about 111 km', () => {
    const a = { latitude: 30, longitude: 31 };
    const b = { latitude: 31, longitude: 31 };
    expect(kmBetween(a, b)).toBeCloseTo(111.2, 0);
  });
});

describe('caloriesFor', () => {
  test('one hour of running at 70 kg is MET 9.8 x 70', () => {
    expect(caloriesFor('running', 3600, 70)).toBe(686);
  });
});

describe('estimateSteps', () => {
  test('5 km of walking is about 6650 steps', () => {
    expect(estimateSteps('walking', 5)).toBe(6650);
  });

  test('cycling has no steps', () => {
    expect(estimateSteps('cycling', 20)).toBe(0);
  });
});

describe('speedKmh', () => {
  test('turns metres per second into km/h', () => {
    expect(speedKmh(10)).toBe(36);
  });

  test('no GPS speed shows 0', () => {
    expect(speedKmh(null)).toBe(0);
    expect(speedKmh(-1)).toBe(0);
  });
});