import { useEffect, useState } from 'react';
import type { WorkoutType } from '@/data/workouts';
import { getForecast, getRoutes, routesFor, type HourForecast, type SuggestedRoute } from '../api';

// VIEW-MODEL: the chosen type and route, the forecast and the routes (each with loading / error).
export function useWorkoutSetupViewModel(onStart: (type: WorkoutType, routeId?: string) => void) {
  const [type, setType] = useState<WorkoutType>('running');
  const [routeId, setRouteId] = useState<string | undefined>(undefined);
  const [forecast, setForecast] = useState<HourForecast[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [routes, setRoutes] = useState<SuggestedRoute[]>([]);
  const [routesLoading, setRoutesLoading] = useState(true);
  const [routesError, setRoutesError] = useState('');

  async function loadForecast() {
    setLoading(true);
    setError('');
    try {
      setForecast(await getForecast());
    } catch {
      setError('Could not load the forecast.');
    } finally {
      setLoading(false);
    }
  }

  async function loadRoutes() {
    setRoutesLoading(true);
    setRoutesError('');
    try {
      setRoutes(await getRoutes());
    } catch {
      setRoutesError('Could not load the routes.');
    } finally {
      setRoutesLoading(false);
    }
  }

  // Load the forecast and the routes once, when the screen opens
  useEffect(() => {
    loadForecast();
    loadRoutes();
  }, []);

  // A new type has different routes, so the chosen route is cleared
  function chooseType(next: WorkoutType) {
    setType(next);
    setRouteId(undefined);
  }

  // Tapping the chosen route again un-chooses it
  function chooseRoute(id: string) {
    setRouteId((current) => (current === id ? undefined : id));
  }

  return {
    type, routeId, forecast, loading, error,
    routes: routesFor(routes, type), routesLoading, routesError,
    retry: loadForecast, retryRoutes: loadRoutes, chooseType, chooseRoute,
    start: () => onStart(type, routeId),
  };
}