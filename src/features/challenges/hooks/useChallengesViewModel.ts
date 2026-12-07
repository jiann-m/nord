import { useEffect, useState } from 'react';
import { useWorkouts } from '@/context/workouts';
import type { Challenge } from '@/data/challenges';
import { getChallenges, joinChallenge, leaveChallenge } from '../api';

export type Filter = 'all' | 'joined' | 'open';

// VIEW-MODEL: loads the challenges, keeps the filter and joins / leaves (saved in Supabase).
export function useChallengesViewModel() {
  const { workouts, loading: workoutsLoading } = useWorkouts();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [busyId, setBusyId] = useState(''); // the challenge being joined or left
  const [actionError, setActionError] = useState('');

  async function load() {
    setError('');
    try {
      setChallenges(await getChallenges(workouts));
    } catch {
      setError('Could not load the challenges. Check your connection.');
    } finally {
      setLoading(false);
    }
  }

  // Load when the screen opens, once my workouts are loaded (they give my progress)
  useEffect(() => {
    if (!workoutsLoading) load();
  }, [workouts, workoutsLoading]);

  async function toggleJoin(id: string) {
    const challenge = challenges.find((c) => c.id === id);
    if (!challenge) return;

    setBusyId(id);
    setActionError('');
    try {
      if (challenge.joined) {
        await leaveChallenge(id);
      } else {
        await joinChallenge(id);
      }
      await load(); // load again: this also saves my progress in the challenge I joined
    } catch {
      setActionError('That did not work. Try again.');
    } finally {
      setBusyId('');
    }
  }

  const visible = challenges.filter((c) => (filter === 'all' ? true : filter === 'joined' ? c.joined : !c.joined));
  const joinedCount = challenges.filter((c) => c.joined).length;
  const joinedText = `You are in ${joinedCount} ${joinedCount === 1 ? 'challenge' : 'challenges'}`;
  const emptyTitle = filter === 'joined' ? 'You have not joined any challenge' : 'No open challenges';

  return {
    loading, error, filter, setFilter, visible, joinedText, emptyTitle, retry: load,
    busyId, actionError, toggleJoin,
  };
}