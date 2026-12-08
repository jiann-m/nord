// MODEL for the game in Live Tracking: coins on the way, XP, levels and distance milestones.
// Plain TypeScript (no React), so it can be tested with Jest (Lab 07).
import type { RoutePoint } from '@/data/workouts';
import { kmBetween } from '@/services/distance';

export type Coin = { id: string; latitude: number; longitude: number };

export const COIN_XP = 10;
export const MILESTONE_XP = 50;
export const MILESTONE_KM = 0.5;
export const XP_PER_LEVEL = 200;
const PICKUP_M = 15; // a coin is collected within this many metres
const COIN_SPACING_M = 60;

// The compass direction from a to b, in degrees (0 = north, 90 = east)
export function bearingBetween(a: RoutePoint, b: RoutePoint) {
  const rad = Math.PI / 180;
  const dLng = (b.longitude - a.longitude) * rad;
  const y = Math.sin(dLng) * Math.cos(b.latitude * rad);
  const x = Math.cos(a.latitude * rad) * Math.sin(b.latitude * rad) - Math.sin(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.cos(dLng);
  return ((Math.atan2(y, x) / rad) + 360) % 360;
}

// The point some metres away from "from" in a direction
export function pointAhead(from: RoutePoint, bearing: number, metres: number): RoutePoint {
  const rad = Math.PI / 180;
  const northM = Math.cos(bearing * rad) * metres;
  const eastM = Math.sin(bearing * rad) * metres;
  return {
    latitude: from.latitude + northM / 111320,
    longitude: from.longitude + eastM / (111320 * Math.cos(from.latitude * rad)),
  };
}

// A coin every 60 m along a route (not on the start itself)
export function coinsAlong(route: RoutePoint[], spacingM = COIN_SPACING_M): Coin[] {
  const coins: Coin[] = [];
  let untilNext = spacingM;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1];
    const b = route[i];
    const segmentM = kmBetween(a, b) * 1000;
    let walked = 0;
    while (segmentM - walked >= untilNext) {
      walked += untilNext;
      const t = walked / segmentM;
      coins.push({
        id: `c${coins.length}`,
        latitude: a.latitude + (b.latitude - a.latitude) * t,
        longitude: a.longitude + (b.longitude - a.longitude) * t,
      });
      untilNext = spacingM;
    }
    untilNext -= segmentM - walked;
  }
  return coins;
}

// No route to follow: three coins ahead of you, where you are heading
export function coinsAhead(me: RoutePoint, heading: number, round: number): Coin[] {
  return [40, 80, 120].map((metres, index) => ({ id: `r${round}-${index}`, ...pointAhead(me, heading, metres) }));
}

// Which coins are close enough to pick up
export function collectCoins(coins: Coin[], me: RoutePoint) {
  const left: Coin[] = [];
  let collected = 0;
  coins.forEach((coin) => {
    if (kmBetween(me, coin) * 1000 <= PICKUP_M) collected += 1;
    else left.push(coin);
  });
  return { left, collected };
}

// How many 0.5 km marks were passed between two distances
export function milestonesPassed(beforeKm: number, nowKm: number) {
  return Math.floor(nowKm / MILESTONE_KM) - Math.floor(beforeKm / MILESTONE_KM);
}

// Level 1 from 0 XP, one level more every 200 XP
export function levelFor(xp: number) {
  return {
    level: Math.floor(xp / XP_PER_LEVEL) + 1,
    progress: (xp % XP_PER_LEVEL) / XP_PER_LEVEL,
    toNext: XP_PER_LEVEL - (xp % XP_PER_LEVEL),
  };
}