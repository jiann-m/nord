import { useEffect, useState } from 'react';
import type { RoutePoint, WorkoutType } from '@/data/workouts';
import { currentPosition, placeAt, routeToPlace, searchPlaces, validQuery, type Place } from '../api';

// VIEW-MODEL for "Where to?": where you are, the search (with validation, loading and errors),
// tapping the exact spot on the 3D map, and the street route there.
export function usePlacePickerViewModel(type: WorkoutType) {
  const [me, setMe] = useState<RoutePoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [place, setPlace] = useState<Place | null>(null);
  const [focus, setFocus] = useState<RoutePoint | null>(null);
  const [route, setRoute] = useState<RoutePoint[]>([]);
  const [routeInfo, setRouteInfo] = useState('');

  async function locate() {
    setLocating(true);
    setLocationError('');
    try {
      const here = await currentPosition();
      setMe(here);
      setFocus(here);
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : 'Could not find where you are.');
    } finally {
      setLocating(false);
    }
  }

  // Find where you are once, when the screen opens
  useEffect(() => {
    locate();
  }, []);

  // Search 400 ms after the user stops typing (not on every letter)
  useEffect(() => {
    setSearchError('');
    if (!validQuery(query)) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const found = await searchPlaces(query, me);
        if (cancelled) return;
        setResults(found);
        if (found.length === 0) setSearchError('No places found. Try another name.');
      } catch {
        if (!cancelled) setSearchError('Could not search. Check the internet connection.');
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  // The street route from you to the place (walking, or cycling)
  useEffect(() => {
    setRoute([]);
    setRouteInfo('');
    if (!place || !me) return;
    const from = me;
    const to = place;
    let cancelled = false;
    async function load() {
      try {
        const found = await routeToPlace(from, to, type);
        if (cancelled) return;
        setRoute(found.points);
        setRouteInfo(`${found.distanceKm.toFixed(1)} km · about ${found.minutes} min ${type === 'cycling' ? 'by bike' : 'on foot'}`);
      } catch {
        if (!cancelled) setRouteInfo('No street route found; the flag will still show the way.');
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [place, me, type]);

  // A search result was chosen
  function choose(result: Place) {
    setPlace(result);
    setFocus({ latitude: result.latitude, longitude: result.longitude });
    setResults([]);
    setQuery('');
  }

  // The user tapped the exact spot on the map
  async function pick(point: RoutePoint) {
    setPlace({ id: 'pinned', name: 'Pinned location', address: '', ...point });
    setPlace(await placeAt(point));
  }

  function clear() {
    setPlace(null);
  }

  return {
    me, locating, locationError, locate,
    query, setQuery, results, searching, searchError, choose,
    place, pick, clear, focus, route, routeInfo,
    destination: place ? { latitude: place.latitude, longitude: place.longitude, name: place.name } : undefined,
  };
}