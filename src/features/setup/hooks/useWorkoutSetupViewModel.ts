import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import type { RoutePoint, WorkoutType } from '@/data/workouts';
import {
  directionsUrl, getForecast, getRoutePoints, getRoutes, routesFor, type HourForecast, type SuggestedRoute,
} from '../api';

// VIEW-MODEL: the chosen type and route, the forecast and the routes (each with loading / error),
// the preview of the chosen route and the directions to its start.
export function useWorkoutSetupViewModel(onStart: (type: WorkoutType, routeId?: string) => void) {
  const [type, setType] = useState<WorkoutType>('running');
  const [routeId, setRouteId] = useState<string | undefined>(undefined);
  const [forecast, setForecast] = useState<HourForecast[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [routes, setRoutes] = useState<SuggestedRoute[]>([]);
  const [routesLoading, setRoutesLoading] = useState(true);
  const [routesError, setRoutesError] = useState('');
  // The preview of the chosen route
  const [previewPoints, setPreviewPoints] = useState<RoutePoint[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [directionsError, setDirectionsError] = useState('');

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

  async function loadPreview(id: string) {
    setPreviewLoading(true);
    setPreviewError('');
    try {
      setPreviewPoints(await getRoutePoints(id));
    } catch {
      setPreviewError('Could not load the route map.');
    } finally {
      setPreviewLoading(false);
    }
  }

  // Load the forecast and the routes once, when the screen opens
  useEffect(() => {
    loadForecast();
    loadRoutes();
  }, []);

  // When a route is chosen, load its points for the preview; with no route, clear it
  useEffect(() => {
    setDirectionsError('');
    if (routeId) {
      loadPreview(routeId);
    } else {
      setPreviewPoints([]);
      setPreviewError('');
    }
  }, [routeId]);

  // A new type has different routes, so the chosen route is cleared
  function chooseType(next: WorkoutType) {
    setType(next);
    setRouteId(undefined);
  }

  // Tapping the chosen route again un-chooses it
  function chooseRoute(id: string) {
    setRouteId((current) => (current === id ? undefined : id));
  }

  function retryPreview() {
    if (routeId) loadPreview(routeId);
  }

  // Open Google Maps (another app) with directions to where the route starts
  async function openDirections() {
    if (previewPoints.length === 0) return;
    setDirectionsError('');
    try {
      await Linking.openURL(directionsUrl(previewPoints[0], type));
    } catch {
      setDirectionsError('Could not open the maps app.');
    }
  }

  return {
    type, routeId, forecast, loading, error,
    routes: routesFor(routes, type), routesLoading, routesError,
    retry: loadForecast, retryRoutes: loadRoutes, chooseType, chooseRoute,
    previewPoints, previewLoading, previewError,
    retryPreview, openDirections, directionsError,
    start: () => onStart(type, routeId),
  };
}