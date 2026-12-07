// MODEL for Achievements: the badges (from Supabase), their progress, the personal records
// and the last 7 days. Badges the user earns and their records are saved in Supabase.
import { supabase } from '@/lib/supabase';
import type { Workout } from '@/data/workouts';
import { bestStreak, daysAgo } from '@/services/activity';

export type BadgeIcon = 'footsteps' | 'barbell' | 'ribbon' | 'medal' | 'sunny' | 'flame' | 'earth';
export type RuleType = 'workout_count' | 'longest_run_km' | 'early_count' | 'streak_days' | 'total_km';

// One row of the badges table
export type BadgeRule = { id: string; title: string; description: string; icon: string; ruleType: RuleType; target: number };

// A badge ready to show: the rule plus how far the user got
export type Badge = {
  id: string;
  title: string;
  description: string;
  icon: BadgeIcon;
  current: number;
  target: number;
  unit: string;
};

// When each badge was earned: { '5k': '2026-12-08T…' }
export type EarnedDates = Record<string, string>;

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const ICONS: BadgeIcon[] = ['footsteps', 'barbell', 'ribbon', 'medal', 'sunny', 'flame', 'earth'];
const UNITS = { workout_count: 'workouts', longest_run_km: 'km', early_count: 'workouts', streak_days: 'days', total_km: 'km' };

// The icon name from the table, or a medal if the app does not know it
function iconFor(name: string): BadgeIcon {
  const found = ICONS.find((icon) => icon === name);
  return found ?? 'medal';
}

// How far the user got for one kind of rule
export function currentFor(ruleType: RuleType, workouts: Workout[]) {
  if (ruleType === 'workout_count') return workouts.length;
  if (ruleType === 'longest_run_km') {
    const runs = workouts.filter((w) => w.type === 'running');
    return Math.max(0, ...runs.map((w) => w.distanceKm));
  }
  if (ruleType === 'early_count') return workouts.filter((w) => new Date(w.startedAt).getHours() < 8).length;
  if (ruleType === 'streak_days') return bestStreak(workouts);
  return workouts.reduce((sum, w) => sum + w.distanceKm, 0); // total_km
}

export function getBadges(rules: BadgeRule[], workouts: Workout[]): Badge[] {
  return rules.map((rule) => ({
    id: rule.id,
    title: rule.title,
    description: rule.description,
    icon: iconFor(rule.icon),
    current: currentFor(rule.ruleType, workouts),
    target: rule.target,
    unit: UNITS[rule.ruleType],
  }));
}

// Badges reached now that are not saved as earned yet
export function newlyEarned(badges: Badge[], earned: EarnedDates) {
  return badges.filter((badge) => badge.current >= badge.target && !earned[badge.id]).map((badge) => badge.id);
}

// The workout that wins, or null when there is none yet
function best(list: Workout[], isBetter: (a: Workout, b: Workout) => boolean) {
  if (list.length === 0) return null;
  return list.reduce((winner, w) => (isBetter(w, winner) ? w : winner));
}

export function getRecords(workouts: Workout[]) {
  const runs = workouts.filter((w) => w.type === 'running');
  const rides = workouts.filter((w) => w.type === 'cycling');
  // Only runs of at least 1 km count for the fastest pace (a few metres would give a silly pace)
  const realRuns = runs.filter((w) => w.distanceKm >= 1);
  return {
    longestRun: best(runs, (a, b) => a.distanceKm > b.distanceKm),
    fastestRun: best(realRuns, (a, b) => a.durationSec / a.distanceKm < b.durationSec / b.distanceKm),
    longestRide: best(rides, (a, b) => a.distanceKm > b.distanceKm),
    longestWorkout: best(workouts, (a, b) => a.durationSec > b.durationSec),
  };
}

// The last 7 days, oldest first, and whether each one had a workout
export function lastSevenDays(workouts: Workout[]) {
  const active = new Set(workouts.map((w) => daysAgo(w.startedAt)));
  return [6, 5, 4, 3, 2, 1, 0].map((day) => ({
    day,
    letter: DAY_LETTERS[new Date(Date.now() - day * DAY_MS).getDay()],
    active: active.has(day),
  }));
}

// ---- Supabase (Lab 06) ----

// The list of badges, from the badges table
export async function fetchBadgeRules(): Promise<BadgeRule[]> {
  const { data, error } = await supabase.from('badges').select('id, title, description, icon, rule_type, target');
  if (error) throw new Error(error.message);
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    icon: row.icon,
    ruleType: row.rule_type,
    target: Number(row.target),
  }));
}

// The badges this user has earned, and when (Row Level Security only returns my rows)
export async function fetchEarnedDates(): Promise<EarnedDates> {
  const { data, error } = await supabase.from('user_badges').select('badge_id, earned_at');
  if (error) throw new Error(error.message);
  const earned: EarnedDates = {};
  for (const row of data) {
    earned[row.badge_id] = row.earned_at;
  }
  return earned;
}

// Save newly earned badges. ignoreDuplicates: a badge already saved keeps its first date.
export async function saveEarnedBadges(badgeIds: string[]) {
  const rows = badgeIds.map((id) => ({ badge_id: id }));
  const { error } = await supabase.from('user_badges').upsert(rows, { ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}

// Save the current records: one row per kind, replaced when a record is beaten
export async function saveRecords(records: ReturnType<typeof getRecords>) {
  const rows = [];
  if (records.longestRun) {
    const w = records.longestRun;
    rows.push({ kind: 'longest_run', value: w.distanceKm, workout_id: w.id, achieved_at: w.startedAt });
  }
  if (records.fastestRun) {
    const w = records.fastestRun;
    rows.push({ kind: 'fastest_run', value: Math.round(w.durationSec / w.distanceKm), workout_id: w.id, achieved_at: w.startedAt });
  }
  if (records.longestRide) {
    const w = records.longestRide;
    rows.push({ kind: 'longest_ride', value: w.distanceKm, workout_id: w.id, achieved_at: w.startedAt });
  }
  if (records.longestWorkout) {
    const w = records.longestWorkout;
    rows.push({ kind: 'longest_workout', value: w.durationSec, workout_id: w.id, achieved_at: w.startedAt });
  }
  if (rows.length === 0) return;

  const { error } = await supabase.from('personal_records').upsert(rows, { onConflict: 'user_id,kind' });
  if (error) throw new Error(error.message);
}