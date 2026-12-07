import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useForegroundPermissions } from 'expo-location';
import { useProfile } from '@/context/profile';
import { useWorkouts } from '@/context/workouts';
import type { RoutePoint, WorkoutType } from '@/data/workouts';
import { formatDistance, formatDuration, formatPace } from '@/services/format';
import { caloriesFor, estimateSteps, guideFor, kmBetween, speedKmh, startGps, startSteps } from '../api';

// VIEW-MODEL: the location permission, the clock, the GPS and step sensor,
// pause / resume / stop, and the live numbers.
export function useLiveTrackingViewModel(type: WorkoutType, routeId: string | undefined, onFinish: () => void) {
  const { profile } = useProfile();
  const { setDraft } = useWorkouts();
  // The location permission, like the camera permission in Lab 07
  const [permission, requestPermission] = useForegroundPermissions();
  const [startedAt] = useState(() => new Date().toISOString());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(true);
  const [confirmingStop, setConfirmingStop] = useState(false);
  const [path, setPath] = useState<RoutePoint[]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [sensorSteps, setSensorSteps] = useState(0);
  const [hasStepSensor, setHasStepSensor] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [guide, setGuide] = useState<RoutePoint[]>([]);

  // The suggested route to follow, from Supabase (none if no route was chosen)
  useEffect(() => {
    async function loadGuide() {
      try {
        setGuide(await guideFor(routeId));
      } catch (error) {
        console.warn('Could not load the route', error); // tracking still works without the guide
      }
    }
    loadGuide();
  }, [routeId]);

  const allowed = permission !== null && permission.granted;
  const recording = allowed && running;

  // The clock: add one second every second while recording.
  // The cleanup stops the timer when paused or when the screen closes (Lab 02).
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setElapsedSec((current) => current + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  // The GPS: add each new point to the path while recording.
  // After a pause, the first point does not add distance (the user may have moved while paused).
  useEffect(() => {
    if (!recording) return;
    let subscription: { remove: () => void } | null = null;
    let closed = false;
    let previous: RoutePoint | null = null;

    function addPoint(point: RoutePoint, speedMs: number | null) {
      const last = previous;
      if (last) setDistanceKm((current) => current + kmBetween(last, point));
      previous = point;
      setPath((current) => [...current, point]);
      setSpeed(speedKmh(speedMs));
      setGpsError('');
    }

    async function start() {
      try {
        const gps = await startGps(addPoint, (message) => setGpsError(message));
        // If the screen closed while the GPS was starting, stop it at once
        if (closed) gps.remove();
        else subscription = gps;
      } catch (error) {
        setGpsError(error instanceof Error ? error.message : 'Could not start the GPS');
      }
    }
    start();

    return () => {
      closed = true;
      if (subscription) subscription.remove();
      setSpeed(0);
    };
  }, [recording]);

  // The step sensor (not for cycling). It counts from 0 each time it starts,
  // so only the new steps since the last update are added.
  useEffect(() => {
    if (!recording || type === 'cycling') return;
    let subscription: { remove: () => void } | null = null;
    let closed = false;
    let counted = 0;

    async function start() {
      try {
        const sensor = await startSteps((steps) => {
          setSensorSteps((current) => current + (steps - counted));
          counted = steps;
        });
        if (!sensor) return; // no sensor: the steps are estimated from the distance
        if (closed) {
          sensor.remove();
          return;
        }
        subscription = sensor;
        setHasStepSensor(true);
      } catch (error) {
        console.warn('Could not start the step sensor', error);
      }
    }
    start();

    return () => {
      closed = true;
      if (subscription) subscription.remove();
    };
  }, [recording, type]);

  const steps = hasStepSensor ? sensorSteps : estimateSteps(type, distanceKm);
  const calories = caloriesFor(type, elapsedSec, profile.weightKg);

  // What the permission screen shows (Lab 07: checking, ask, refused for good)
  let access: 'checking' | 'ask' | 'settings' | 'allowed' = 'allowed';
  if (permission === null) access = 'checking';
  else if (!permission.granted) access = permission.canAskAgain ? 'ask' : 'settings';

  function allowLocation() {
    requestPermission();
  }

  function openSettings() {
    Linking.openSettings();
  }

  function togglePause() {
    setRunning((current) => !current);
  }

  // Stop asks first; the clock waits while the question is open
  function askStop() {
    setRunning(false);
    setConfirmingStop(true);
  }

  function keepGoing() {
    setConfirmingStop(false);
    setRunning(true);
  }

  // Save what was recorded as a draft; Workout Summary shows it and saves it.
  // The phone makes the id, so Supabase can use it as the row's id (Lab 06, Part 6).
  function finish() {
    setDraft({
      id: Crypto.randomUUID(),
      type,
      startedAt,
      durationSec: elapsedSec,
      distanceKm: Number(distanceKm.toFixed(2)),
      steps,
      calories,
      route: path,
    });
    onFinish();
  }

  // The line under the clock
  let status = 'GPS on';
  if (gpsError) status = gpsError;
  else if (path.length === 0) status = 'Finding your location…';
  else if (!hasStepSensor && type !== 'cycling') status = 'GPS on · steps estimated';

  return {
    title: type.charAt(0).toUpperCase() + type.slice(1),
    access, allowLocation, openSettings,
    running, confirmingStop, path, guide, status, hasError: gpsError !== '',
    time: formatDuration(elapsedSec),
    tiles: [
      { label: 'Distance', value: formatDistance(distanceKm, profile.units) },
      { label: 'Pace', value: formatPace(elapsedSec, distanceKm, profile.units) },
      { label: 'Speed', value: `${speed.toFixed(1)} km/h` },
      { label: type === 'cycling' ? 'Steps (none on a bike)' : 'Steps', value: steps.toLocaleString() },
      { label: 'Calories', value: `${calories} kcal` },
    ],
    togglePause, askStop, keepGoing, finish,
  };
}