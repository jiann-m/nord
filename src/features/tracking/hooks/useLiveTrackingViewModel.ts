import { useEffect, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useForegroundPermissions } from 'expo-location';
import { useProfile } from '@/context/profile';
import { useWorkouts } from '@/context/workouts';
import type { RoutePoint, WorkoutType } from '@/data/workouts';
import { formatDistance, formatDuration, formatPace } from '@/services/format';
import type { Destination } from '@/app/navigation/types';
import { caloriesFor, estimateSteps, guideFor, kmBetween, speedKmh, startGps, startSteps, streetRouteTo } from '../api';
import {
  bearingBetween, coinsAhead, coinsAlong, collectCoins, levelFor, milestonesPassed, COIN_XP, MILESTONE_XP, type Coin,
} from '../game';

// A small buzz on the phone (Lab 07: haptics). The browser has none.
function buzz(kind: 'coin' | 'milestone') {
  if (Platform.OS === 'web') return;
  const done = kind === 'coin'
    ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  done.catch(() => {});
}

// VIEW-MODEL: the location permission, the clock, the GPS and step sensor,
// pause / resume / stop, the live numbers, and the game (coins, XP, levels, milestones).
export function useLiveTrackingViewModel(
  type: WorkoutType,
  routeId: string | undefined,
  destination: Destination | undefined,
  onFinish: () => void,
) {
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
  // The game
  const [heading, setHeading] = useState<number | null>(null);
  const [coins, setCoins] = useState<Coin[]>([]);
  const [xp, setXp] = useState(0);
  const [reward, setReward] = useState('');
  // Which map is shown: the 3D game view (Mapbox) or the Google Map of the route
  const [view, setView] = useState<'3d' | 'map'>('3d');
  const coinRound = useRef(0);
  const lastKm = useRef(0);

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

  // A place was picked on the map: at the first GPS point, ask Mapbox for the street route there
  const me = path.length > 0 ? path[path.length - 1] : null;
  const hasFix = me !== null;
  useEffect(() => {
    if (!destination || !me || routeId) return;
    const from = me;
    const to = destination;
    async function loadStreetRoute() {
      try {
        setGuide(await streetRouteTo(from, to, type));
      } catch (error) {
        console.warn('Could not load the street route', error); // the flag still shows where to go
      }
    }
    loadStreetRoute();
    // only once, when the first point arrives
  }, [hasFix]);

  // A route to follow: put coins along it
  useEffect(() => {
    if (guide.length > 1) setCoins(coinsAlong(guide));
  }, [guide]);

  // Show a reward for a moment
  useEffect(() => {
    if (!reward) return;
    const timer = setTimeout(() => setReward(''), 1600);
    return () => clearTimeout(timer);
  }, [reward]);

  // Every new position: turn to face where you walk, pick up close coins, add new coins ahead
  useEffect(() => {
    if (!me) return;
    let facing = heading;
    if (path.length > 1) {
      const before = path[path.length - 2];
      if (kmBetween(before, me) * 1000 >= 2) {
        facing = bearingBetween(before, me);
        setHeading(facing);
      }
    }
    const { left, collected } = collectCoins(coins, me);
    if (collected > 0) {
      setCoins(left);
      setXp((current) => current + collected * COIN_XP);
      setReward(`+${collected * COIN_XP} XP`);
      buzz('coin');
    } else if (guide.length === 0 && left.length === 0 && facing !== null) {
      coinRound.current += 1;
      setCoins(coinsAhead(me, facing, coinRound.current));
    }
  }, [me]);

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

  // Every 0.5 km: a milestone bonus
  useEffect(() => {
    const passed = milestonesPassed(lastKm.current, distanceKm);
    lastKm.current = distanceKm;
    if (passed <= 0) return;
    setXp((current) => current + passed * MILESTONE_XP);
    setReward(`${formatDistance(Math.floor(distanceKm * 2) / 2, profile.units)} reached · +${passed * MILESTONE_XP} XP`);
    buzz('milestone');
  }, [distanceKm]);

  const steps = hasStepSensor ? sensorSteps : estimateSteps(type, distanceKm);
  const level = levelFor(xp);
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

  function toggleView() {
    setView((current) => (current === '3d' ? 'map' : '3d'));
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

  const tiles = [
    { label: 'Distance', value: formatDistance(distanceKm, profile.units) },
    { label: 'Pace', value: formatPace(elapsedSec, distanceKm, profile.units) },
    { label: 'Speed', value: `${speed.toFixed(1)} km/h` },
    { label: type === 'cycling' ? 'Steps (none on a bike)' : 'Steps', value: steps.toLocaleString() },
    { label: 'Calories', value: `${calories} kcal` },
  ];

  return {
    title: type.charAt(0).toUpperCase() + type.slice(1),
    access, allowLocation, openSettings,
    running, confirmingStop, path, guide, status, hasError: gpsError !== '',
    me, heading, coins, pin: destination ?? null, destinationName: destination?.name ?? '',
    xp, level: level.level, levelProgress: level.progress, toNextLevel: level.toNext, reward,
    time: formatDuration(elapsedSec),
    tiles,
    // Four fit over the map: speed is left out (pace says the same)
    mapTiles: tiles.filter((tile) => tile.label !== 'Speed'),
    view, toggleView,
    togglePause, askStop, keepGoing, finish,
  };
}