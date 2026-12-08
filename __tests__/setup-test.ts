import { directionsUrl, routesFor, type SuggestedRoute } from '../src/features/setup/api';

// A fake for Supabase: tests do not talk to the internet (Lab 07: jest.mock)
jest.mock('../src/lib/supabase', () => ({ supabase: {} }));

const START = { latitude: 30.1185, longitude: 31.605 };

describe('directionsUrl', () => {
  test('a run gets walking directions to the start', () => {
    expect(directionsUrl(START, 'running')).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=30.1185,31.605&travelmode=walking',
    );
  });

  test('a ride gets cycling directions', () => {
    expect(directionsUrl(START, 'cycling')).toContain('travelmode=bicycling');
  });

  test('a walk gets walking directions', () => {
    expect(directionsUrl(START, 'walking')).toContain('travelmode=walking');
  });
});

describe('routesFor', () => {
  const routes: SuggestedRoute[] = [
    { id: 'r1', name: 'Campus loop', distanceKm: 3.6, types: ['running', 'walking'] },
    { id: 'r2', name: 'Ring road', distanceKm: 20, types: ['cycling'] },
  ];

  test('only the routes made for that workout type', () => {
    expect(routesFor(routes, 'walking').map((r) => r.id)).toEqual(['r1']);
    expect(routesFor(routes, 'cycling').map((r) => r.id)).toEqual(['r2']);
  });

  test('a route for two types shows for both', () => {
    expect(routesFor(routes, 'running').map((r) => r.id)).toEqual(['r1']);
    expect(routesFor(routes, 'walking').map((r) => r.id)).toEqual(['r1']);
  });

  test('no routes gives an empty list', () => {
    expect(routesFor([], 'running')).toEqual([]);
  });
});