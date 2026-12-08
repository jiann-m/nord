import { directionsApiUrl, parsePlaces, parseRoute, searchUrl, validQuery } from '../src/services/places';

describe('validQuery', () => {
  test('needs at least 2 letters', () => {
    expect(validQuery(' a ')).toBe(false);
    expect(validQuery('BUE')).toBe(true);
  });
});

describe('Mapbox URLs', () => {
  test('the search is encoded and near you', () => {
    const url = searchUrl('Cairo Festival City', { latitude: 30.1, longitude: 31.6 });
    expect(url).toContain('q=Cairo%20Festival%20City');
    expect(url).toContain('proximity=31.6,30.1');
  });

  test('cycling asks for a cycling route, longitude first', () => {
    const url = directionsApiUrl({ latitude: 30, longitude: 31 }, { latitude: 30.1, longitude: 31.1 }, 'cycling');
    expect(url).toContain('/cycling/31,30;31.1,30.1');
  });
});

describe('parsing the answers', () => {
  test('a Search Box feature becomes a place', () => {
    const json = {
      features: [{ properties: { mapbox_id: 'x1', name: 'BUE', full_address: 'El Shorouk, Cairo', coordinates: { latitude: 30.1185, longitude: 31.605 } } }],
    };
    expect(parsePlaces(json)).toEqual([
      { id: 'x1', name: 'BUE', address: 'El Shorouk, Cairo', latitude: 30.1185, longitude: 31.605 },
    ]);
  });

  test('a Directions route becomes points, km and minutes', () => {
    const json = { routes: [{ distance: 1500, duration: 1080, geometry: { coordinates: [[31.6, 30.1], [31.61, 30.11]] } }] };
    const route = parseRoute(json);
    expect(route.points[0]).toEqual({ latitude: 30.1, longitude: 31.6 });
    expect(route.distanceKm).toBe(1.5);
    expect(route.minutes).toBe(18);
  });

  test('no route is an error', () => {
    expect(() => parseRoute({ routes: [] })).toThrow('No route found');
  });
});