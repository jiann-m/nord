import { useEffect, useState } from 'react';
import { useProfile } from '@/context/profile';
import { useWorkouts } from '@/context/workouts';
import { formatDistance, formatDuration } from '@/services/format';
import { dailyAverage, getPhoneSteps, getStats, routesFor, type Period } from '../api';

// VIEW-MODEL: the chosen period, the numbers the screen shows (already formatted),
// the routes for the map and the steps from the phone's step sensor.
export function useStatsViewModel() {
  const { workouts, loading, error, reload } = useWorkouts();
  const { profile } = useProfile();
  const [period, setPeriod] = useState<Period>('week');
  // The phone's own step count (null until it is read)
  const [phoneSteps, setPhoneSteps] = useState<{ today: number; week: number } | null>(null);
  const [stepsLoading, setStepsLoading] = useState(true);
  const [stepsError, setStepsError] = useState('');

  async function loadSteps() {
    setStepsLoading(true);
    setStepsError('');
    try {
      setPhoneSteps(await getPhoneSteps(new Date()));
    } catch (error) {
      setStepsError(error instanceof Error ? error.message : 'Could not read your steps.');
    } finally {
      setStepsLoading(false);
    }
  }

  // Read the steps once, when the screen opens
  useEffect(() => {
    loadSteps();
  }, []);

  const stats = getStats(workouts, period);
  // Words that change with the period
  const before = period === 'week' ? 'last week' : 'the 4 weeks before';
  const emptyTitle = period === 'week' ? 'No workouts this week' : 'No workouts in the last 4 weeks';

  const changeText =
    stats.change === null
      ? `No workouts ${before} to compare with`
      : `${stats.change >= 0 ? '▲' : '▼'} ${Math.abs(stats.change)}% distance vs ${before}`;

  const tiles = [
    { label: 'Distance', value: formatDistance(stats.now.distanceKm, profile.units) },
    { label: 'Time', value: formatDuration(stats.now.durationSec) },
    { label: 'Calories', value: `${stats.now.calories} kcal` },
    { label: 'Workouts', value: String(stats.now.count) },
  ];

  const typeRows = stats.byType.map((row) => ({
    type: row.type,
    label: row.type.charAt(0).toUpperCase() + row.type.slice(1),
    share: row.share,
    caption: `${formatDistance(row.distanceKm, profile.units)} · ${row.count} ${row.count === 1 ? 'workout' : 'workouts'}`,
  }));

  // The map: every GPS route of this period
  const routes = routesFor(workouts, period);
  const periodWords = period === 'week' ? 'this week' : 'in the last 4 weeks';
  let mapCaption = `${routes.length} ${routes.length === 1 ? 'route' : 'routes'} ${periodWords}`;
  if (routes.length === 0) mapCaption = `No GPS routes ${periodWords}`;

  // The steps from the phone, ready to show
  let stepTiles: { label: string; value: string }[] = [];
  if (phoneSteps) {
    stepTiles = [
      { label: 'Today', value: phoneSteps.today.toLocaleString() },
      { label: 'Last 7 days', value: phoneSteps.week.toLocaleString() },
      { label: 'Daily average', value: dailyAverage(phoneSteps.week).toLocaleString() },
    ];
  }

  return {
    // The full-screen spinner only while the first list is loading
    loading: loading && workouts.length === 0, error, retry: reload,
    period, setPeriod, emptyTitle, isEmpty: stats.now.count === 0,
    tiles, changeText, bars: stats.bars, typeRows, units: profile.units,
    routes, mapCaption,
    stepTiles, stepsLoading, stepsError, retrySteps: loadSteps,
  };
}