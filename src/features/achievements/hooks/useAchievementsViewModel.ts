import { useEffect, useState } from 'react';
import { useProfile } from '@/context/profile';
import { useWorkouts } from '@/context/workouts';
import type { Workout } from '@/data/workouts';
import { formatDate, formatDistance, formatDuration, formatPace } from '@/services/format';
import { bestStreak, currentStreak } from '@/services/activity';
import {
  fetchBadgeRules, fetchEarnedDates, getBadges, getRecords, lastSevenDays, newlyEarned,
  saveEarnedBadges, saveRecords, type BadgeRule, type EarnedDates,
} from '../api';

// VIEW-MODEL: streak, badges (earned or with progress) and personal records, ready to show.
// The badges come from Supabase; new badges and records are saved there.
export function useAchievementsViewModel() {
  const { workouts, loading: workoutsLoading } = useWorkouts();
  const { profile } = useProfile();
  const [rules, setRules] = useState<BadgeRule[]>([]);
  const [earnedDates, setEarnedDates] = useState<EarnedDates>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const loadedRules = await fetchBadgeRules();
      const loadedDates = await fetchEarnedDates();

      // Save the badges reached since last time, with today's date
      const newIds = newlyEarned(getBadges(loadedRules, workouts), loadedDates);
      if (newIds.length > 0) {
        await saveEarnedBadges(newIds);
        const now = new Date().toISOString();
        for (const id of newIds) {
          loadedDates[id] = now;
        }
      }

      // Keep the personal records in Supabase up to date
      await saveRecords(getRecords(workouts));

      setRules(loadedRules);
      setEarnedDates(loadedDates);
    } catch (err) {
      console.warn('Could not load the badges', err);
      setError('Could not load your badges.');
    } finally {
      setLoading(false);
    }
  }

  // Load when the screen opens, and again when the list of workouts changes
  // (wait until the workouts are loaded, so no badge is checked against an empty list)
  useEffect(() => {
    if (!workoutsLoading) load();
  }, [workouts, workoutsLoading]);

  const badges = getBadges(rules, workouts).map((badge) => {
    const earnedAt = earnedDates[badge.id];
    const earned = earnedAt !== undefined;
    const shown = Math.min(badge.current, badge.target);
    return {
      ...badge,
      earned,
      progress: badge.current / badge.target,
      progressText: earned
        ? `Earned ${formatDate(earnedAt)}`
        : `${Number.isInteger(shown) ? shown : shown.toFixed(1)} / ${badge.target} ${badge.unit}`,
    };
  });
  const earnedCount = badges.filter((badge) => badge.earned).length;

  const records = getRecords(workouts);
  // One row per record; workoutId lets the row open that workout
  function recordRow(label: string, workout: Workout | null, value: (w: Workout) => string) {
    return {
      label,
      value: workout ? value(workout) : '—',
      date: workout ? formatDate(workout.startedAt) : 'No workout yet',
      workoutId: workout ? workout.id : null,
    };
  }
  const recordRows = [
    recordRow('Longest run', records.longestRun, (w) => formatDistance(w.distanceKm, profile.units)),
    recordRow('Fastest run pace', records.fastestRun, (w) => formatPace(w.durationSec, w.distanceKm, profile.units)),
    recordRow('Longest ride', records.longestRide, (w) => formatDistance(w.distanceKm, profile.units)),
    recordRow('Longest workout', records.longestWorkout, (w) => formatDuration(w.durationSec)),
  ];

  const streak = currentStreak(workouts);

  return {
    streakText: `${streak} ${streak === 1 ? 'day' : 'days'}`,
    bestText: `Best streak: ${bestStreak(workouts)} days`,
    week: lastSevenDays(workouts),
    badges,
    badgesTitle: `Badges · ${earnedCount} of ${badges.length}`,
    badgesLoading: loading && rules.length === 0,
    badgesError: error,
    retry: load,
    recordRows,
  };
}